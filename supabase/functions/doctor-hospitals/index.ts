// Supabase Edge Function: doctor-hospitals
// Equivalent to /api/doctor/hospitals/*:
//   GET  /doctor-hospitals             -> list caller's hospital memberships
//   POST /doctor-hospitals/request     -> { hospitalId, message } (verified MFA doctor)
//   POST /doctor-hospitals/:id/leave   -> leave/cancel membership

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

  const url = new URL(req.url);
  const pathParts = url.pathname.split("/").filter(Boolean);
  const tail = pathParts[pathParts.length - 1] ?? "";
  const maybeId = pathParts.length >= 2 ? pathParts[pathParts.length - 2] : "";

  if (req.method === "GET") {
    const { data, error } = await client.rpc("get_doctor_hospital_memberships");
    if (error) {
      return jsonResponse({ error: error.message || "Could not load memberships" }, 400);
    }
    return jsonResponse({ memberships: Array.isArray(data) ? data : [] });
  }

  if (req.method === "POST") {
    let body: Record<string, unknown> = {};
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      body = {};
    }

    if (tail === "leave") {
      const targetId =
        (typeof body.id === "string" && body.id.trim()) ||
        (maybeId && maybeId !== "doctor-hospitals" ? maybeId : "");
      if (!targetId) {
        return jsonResponse({ error: "Membership ID is required" }, 400);
      }
      const { error } = await client.rpc("leave_doctor_hospital_membership", {
        target_membership_id: targetId,
      });
      if (error) {
        return jsonResponse({ error: error.message || "Could not leave hospital" }, 403);
      }
      return jsonResponse({ left: true });
    }

    // Default: /request
    const hospitalId =
      typeof body.hospitalId === "string" ? body.hospitalId.trim() : "";
    const message = typeof body.message === "string" ? body.message : null;
    if (!hospitalId) {
      return jsonResponse({ error: "hospitalId is required" }, 400);
    }

    const { data: membershipId, error } = await client.rpc(
      "request_doctor_hospital_membership",
      {
        target_hospital_id: hospitalId,
        input_message: message,
      }
    );
    if (error) {
      return jsonResponse({ error: error.message || "Could not submit request" }, 400);
    }
    return jsonResponse({ id: membershipId, status: "pending" }, 201);
  }

  return jsonResponse({ error: "Method not allowed" }, 405);
});
