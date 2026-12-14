// Supabase Edge Function: send-notification-email
// Sends plain-language email alerts for access requests, transfer requests, and approvals
// when RESEND_API_KEY is configured in Supabase Edge Function Secrets.
// Falls back cleanly (HTTP 200 { sent: false, skipped: true }) when email is not configured.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

type NotificationEvent =
  | "access_requested"
  | "transfer_requested"
  | "transfer_approved"
  | "access_approved"
  | "emergency_helper_approved";

interface EmailPayload {
  event: NotificationEvent;
  patientId: string;
  doctorName?: string;
  hospitalName?: string;
  fromHospitalName?: string;
  helperName?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildCorsHeaders(req: Request): Record<string, string> {
  const allowedOrigin = Deno.env.get("APP_URL") || "";
  const origin = req.headers.get("Origin") || "";
  const allowOrigin =
    allowedOrigin && origin === allowedOrigin ? origin : allowedOrigin || origin || "null";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

Deno.serve(async (req: Request) => {
  const corsHeaders = buildCorsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const resendApiKey = Deno.env.get("RESEND_API_KEY");
  const fromEmail =
    Deno.env.get("NOTIFICATION_FROM_EMAIL") || "UniCase <noreply@unicase.local>";
  const appUrl = Deno.env.get("APP_URL") || "";

  if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
    return new Response(
      JSON.stringify({ sent: false, skipped: true, reason: "server_env_missing" }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const {
    data: { user },
    error: authError,
  } = await userClient.auth.getUser();

  if (authError || !user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  if (!resendApiKey) {
    return new Response(
      JSON.stringify({ sent: false, skipped: true, reason: "email_not_configured" }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  let body: EmailPayload;
  try {
    body = (await req.json()) as EmailPayload;
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON payload" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  if (!body?.patientId || !body?.event) {
    return new Response(JSON.stringify({ error: "Missing patientId or event" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey);

  // Verify the patient exists and caller participates in the workflow
  const { data: patient } = await adminClient
    .from("patients")
    .select("id, owner_user_id, email")
    .eq("id", body.patientId)
    .maybeSingle();

  if (!patient) {
    return new Response(JSON.stringify({ error: "Patient not found" }), {
      status: 404,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const isOwner = patient.owner_user_id === user.id;
  const [{ data: helperRow }, { data: staffDoc }, { data: staffNurse }] =
    await Promise.all([
      adminClient
        .from("emergency_helpers")
        .select("id")
        .eq("patient_id", patient.id)
        .eq("helper_user_id", user.id)
        .eq("is_enabled", true)
        .maybeSingle(),
      adminClient
        .from("doctors")
        .select("id")
        .eq("user_id", user.id)
        .eq("status", "verified")
        .maybeSingle(),
      adminClient
        .from("nurses")
        .select("id")
        .eq("user_id", user.id)
        .eq("status", "verified")
        .maybeSingle(),
    ]);

  if (!isOwner && !helperRow && !staffDoc && !staffNurse) {
    return new Response(JSON.stringify({ error: "Forbidden" }), {
      status: 403,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Resolve target email from Auth without leaking emails to client
  const { data: ownerUser } = await adminClient.auth.admin.getUserById(
    patient.owner_user_id
  );
  const recipientEmail = ownerUser?.user?.email || patient.email;

  if (!recipientEmail) {
    return new Response(
      JSON.stringify({ sent: false, skipped: true, reason: "no_recipient_email" }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const doctorName = escapeHtml(body.doctorName || "A doctor");
  const hospitalName = escapeHtml(body.hospitalName || "a clinic");
  const fromHospitalName = escapeHtml(body.fromHospitalName || "your previous hospital");
  const helperName = escapeHtml(body.helperName || "Your Emergency Helper");
  const safeAppLink = appUrl ? `${escapeHtml(appUrl)}/app/notifications` : "";

  let subject = "UniCase notification";
  let messageHtml = "<p>You have a new update in UniCase.</p>";

  switch (body.event) {
    case "access_requested":
      subject = "UniCase: A doctor asked to view your records";
      messageHtml = `<p>${doctorName} from ${hospitalName} asked for permission to view your Health Card records. Nothing is shared unless you tap <strong>Yes, allow</strong>.</p>`;
      break;
    case "transfer_requested":
      subject = "UniCase: Hospital record transfer request";
      messageHtml = `<p>${doctorName} at ${hospitalName} requested a transfer of your records from ${fromHospitalName}. Nothing is shared until you tap <strong>Yes, allow</strong>.</p>`;
      break;
    case "access_approved":
    case "transfer_approved":
      subject = "UniCase: Record sharing approved";
      messageHtml = `<p>Sharing with ${doctorName} (${hospitalName}) is now active. You can review or stop sharing anytime in UniCase.</p>`;
      break;
    case "emergency_helper_approved":
      subject = "UniCase: Your Emergency Helper approved sharing for you";
      messageHtml = `<p><strong>${helperName}</strong> approved a sharing request for ${doctorName} (${hospitalName}) on your behalf. Open UniCase anytime to review your activity log or stop sharing.</p>`;
      break;
  }

  const fullHtml = `
    <div style="font-family: sans-serif; color: #0F3D2E; max-width: 560px; margin: 0 auto; padding: 24px; background: #EAF6EF; border-radius: 16px;">
      <div style="background: #1F8A5B; color: #ffffff; padding: 14px 20px; border-radius: 12px; font-weight: bold; font-size: 18px;">
        UniCase
      </div>
      <div style="background: #ffffff; padding: 20px; border-radius: 12px; margin-top: 16px; border: 1px solid #B8DEC9; font-size: 16px; line-height: 1.5;">
        ${messageHtml}
        ${safeAppLink ? `<p style="margin-top: 18px;"><a href="${safeAppLink}" style="display: inline-block; background: #1F8A5B; color: #ffffff; text-decoration: none; padding: 12px 20px; border-radius: 10px; font-weight: 600;">Open UniCase Notifications</a></p>` : ""}
      </div>
    </div>
  `;

  const emailRes = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [recipientEmail],
      subject,
      html: fullHtml,
    }),
  });

  if (!emailRes.ok) {
    return new Response(
      JSON.stringify({ sent: false, skipped: false, reason: "provider_error" }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  return new Response(JSON.stringify({ sent: true }), {
    status: 200,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
