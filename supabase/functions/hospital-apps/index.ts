// Supabase Edge Function: hospital-apps
// Equivalent to /api/hospital-apps:
//   POST   /hospital-apps               -> submit hospital application (applicant stays current role until approved)
//   GET    /hospital-apps?mine=1        -> applicant's own applications
//   GET    /hospital-apps               -> SUPER_ADMIN lists all applications (or caller's own if not super_admin)
//   POST   /hospital-apps/:id/approve   -> SUPER_ADMIN approves (creates new hospital if unlisted + hospital_admins + sets role hospital_admin)
//   POST   /hospital-apps/:id/reject    -> SUPER_ADMIN rejects (reason required)

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  if (!supabaseUrl || !anonKey) {
    return jsonResponse({ error: "Missing Supabase environment" }, 500);
  }

  const authHeader = req.headers.get("Authorization") ?? "";
  if (!authHeader) {
    return jsonResponse({ error: "Authentication required" }, 401);
  }

  const client = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: userData, error: userErr } = await client.auth.getUser();
  if (userErr || !userData?.user) {
    return jsonResponse({ error: "Authentication required" }, 401);
  }
  const userId = userData.user.id;

  const url = new URL(req.url);
  const pathParts = url.pathname.split("/").filter(Boolean);
  const tailAction = pathParts[pathParts.length - 1];
  const maybeId = pathParts.length >= 2 ? pathParts[pathParts.length - 2] : null;

  if (req.method === "GET") {
    const mineOnly = url.searchParams.get("mine") === "1";
    const { data: profile } = await client
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .maybeSingle();

    const isSuperAdmin = profile?.role === "super_admin";

    let query = client
      .from("hospital_applications")
      .select("*, hospitals:hospital_id(name, city, area, state)")
      .order("created_at", { ascending: false });

    if (mineOnly || !isSuperAdmin) {
      query = query.eq("applicant_user_id", userId);
    }

    const { data, error } = await query;
    if (error) {
      return jsonResponse({ error: "Could not load hospital applications" }, 400);
    }
    return jsonResponse({ applications: data ?? [] });
  }

  if (req.method === "POST") {
    let body: Record<string, unknown> = {};
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      body = {};
    }

    const action =
      tailAction === "approve" || tailAction === "reject"
        ? tailAction
        : typeof body.action === "string"
        ? body.action
        : "submit";

    if (action === "approve") {
      const targetId =
        (typeof body.id === "string" && body.id) ||
        (maybeId && maybeId !== "hospital-apps" ? maybeId : "");
      if (!targetId) {
        return jsonResponse({ error: "Application ID is required" }, 400);
      }

      const { data: hospitalId, error } = await client.rpc(
        "approve_hospital_application",
        { target_app_id: targetId }
      );
      if (error) {
        return jsonResponse({ error: error.message || "Could not approve application" }, 403);
      }
      return jsonResponse({ approved: true, hospitalId });
    }

    if (action === "reject") {
      const targetId =
        (typeof body.id === "string" && body.id) ||
        (maybeId && maybeId !== "hospital-apps" ? maybeId : "");
      const reason = typeof body.reason === "string" ? body.reason.trim() : "";
      if (!targetId) {
        return jsonResponse({ error: "Application ID is required" }, 400);
      }
      if (reason.length < 3) {
        return jsonResponse({ error: "A rejection reason is required" }, 400);
      }

      const { error } = await client.rpc("reject_hospital_application", {
        target_app_id: targetId,
        reason,
      });
      if (error) {
        return jsonResponse({ error: error.message || "Could not reject application" }, 403);
      }
      return jsonResponse({ rejected: true });
    }

    // Default: submit application
    const { data: appId, error } = await client.rpc(
      "submit_hospital_application",
      {
        target_hospital_id:
          typeof body.hospitalId === "string" && body.hospitalId.trim()
            ? body.hospitalId.trim()
            : null,
        input_new_hospital_name:
          typeof body.newHospitalName === "string" ? body.newHospitalName : null,
        input_city: typeof body.city === "string" ? body.city : null,
        input_registration_no:
          typeof body.registrationNo === "string" ? body.registrationNo : null,
        input_contact_person:
          typeof body.contactPerson === "string" ? body.contactPerson : null,
        input_contact_phone:
          typeof body.contactPhone === "string" ? body.contactPhone : null,
        input_contact_email:
          typeof body.contactEmail === "string" ? body.contactEmail : null,
        input_document_path:
          typeof body.documentPath === "string" ? body.documentPath : null,
      }
    );

    if (error) {
      return jsonResponse({ error: error.message || "Could not submit application" }, 400);
    }

    return jsonResponse({ id: appId, status: "pending" }, 201);
  }

  return jsonResponse({ error: "Method not allowed" }, 405);
});
