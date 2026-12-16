// Supabase Edge Function: hospital-portal
// Equivalent to /api/hospital/* (HOSPITAL_ADMIN, strictly scoped to their own hospital):
//   GET   /hospital
//   GET   /hospital/doctor-requests
//   POST  /hospital/doctor-requests/:id/approve
//   POST  /hospital/doctor-requests/:id/reject    { reason }
//   GET   /hospital/doctors
//   POST  /hospital/doctors/:id/remove            { reason }
//   GET   /hospital/nurse-requests
//   POST  /hospital/nurse-requests/:id/approve
//   POST  /hospital/nurse-requests/:id/reject     { reason }
//   GET   /hospital/nurses
//   POST  /hospital/nurses/:id/remove             { reason }
//   PATCH /hospital/details                       { name, area, phone, address }

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS",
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
  const parts = url.pathname.split("/").filter(Boolean);
  // Strip function name prefix ('hospital-portal' or 'hospital')
  const rel = parts.slice(parts.indexOf("hospital-portal") >= 0 ? parts.indexOf("hospital-portal") + 1 : 0);

  if (req.method === "GET") {
    const resource = rel[0] ?? "dashboard";

    if (resource === "doctor-requests") {
      const { data, error } = await client.rpc("get_hospital_doctor_requests");
      if (error) return jsonResponse({ error: error.message }, 403);
      return jsonResponse({ requests: Array.isArray(data) ? data : [] });
    }

    if (resource === "doctors") {
      const { data, error } = await client.rpc("get_hospital_doctors");
      if (error) return jsonResponse({ error: error.message }, 403);
      return jsonResponse({ doctors: Array.isArray(data) ? data : [] });
    }

    if (resource === "nurse-requests") {
      const { data, error } = await client.rpc("get_hospital_nurse_requests");
      if (error) return jsonResponse({ error: error.message }, 403);
      return jsonResponse({ requests: Array.isArray(data) ? data : [] });
    }

    if (resource === "nurses") {
      const { data, error } = await client.rpc("get_hospital_nurses");
      if (error) return jsonResponse({ error: error.message }, 403);
      return jsonResponse({ nurses: Array.isArray(data) ? data : [] });
    }

    const { data, error } = await client.rpc("get_hospital_admin_dashboard");
    if (error) return jsonResponse({ error: error.message }, 403);
    return jsonResponse({ dashboard: data });
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    body = {};
  }

  if (req.method === "PATCH") {
    const { data, error } = await client.rpc("update_hospital_details", {
      input_name: typeof body.name === "string" ? body.name : "",
      input_area: typeof body.area === "string" ? body.area : null,
      input_phone: typeof body.phone === "string" ? body.phone : null,
      input_address: typeof body.address === "string" ? body.address : null,
    });
    if (error) return jsonResponse({ error: error.message }, 400);
    return jsonResponse({ hospital: data });
  }

  if (req.method === "POST") {
    const resource = rel[0] ?? "";
    const targetId = rel[1] ?? (typeof body.id === "string" ? body.id : "");
    const action = rel[2] ?? (typeof body.action === "string" ? body.action : "");
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";

    if (!targetId) {
      return jsonResponse({ error: "Target ID is required" }, 400);
    }

    if (resource === "doctor-requests" && action === "approve") {
      const { error } = await client.rpc("approve_hospital_doctor_request", {
        target_membership_id: targetId,
      });
      if (error) return jsonResponse({ error: error.message }, 403);
      return jsonResponse({ approved: true });
    }

    if (resource === "doctor-requests" && action === "reject") {
      if (reason.length < 3) {
        return jsonResponse({ error: "A rejection reason is required" }, 400);
      }
      const { error } = await client.rpc("reject_hospital_doctor_request", {
        target_membership_id: targetId,
        reason,
      });
      if (error) return jsonResponse({ error: error.message }, 403);
      return jsonResponse({ rejected: true });
    }

    if (resource === "doctors" && action === "remove") {
      if (reason.length < 3) {
        return jsonResponse({ error: "A removal reason is required" }, 400);
      }
      const { error } = await client.rpc("remove_hospital_doctor", {
        target_membership_id: targetId,
        reason,
      });
      if (error) return jsonResponse({ error: error.message }, 403);
      return jsonResponse({ removed: true });
    }

    if (resource === "nurse-requests" && action === "approve") {
      const { error } = await client.rpc("approve_nurse_application", {
        target_nurse_id: targetId,
      });
      if (error) return jsonResponse({ error: error.message }, 403);
      return jsonResponse({ approved: true });
    }

    if (resource === "nurse-requests" && action === "reject") {
      if (reason.length < 3) {
        return jsonResponse({ error: "A rejection reason is required" }, 400);
      }
      const { error } = await client.rpc("reject_nurse_application", {
        target_nurse_id: targetId,
        reason,
      });
      if (error) return jsonResponse({ error: error.message }, 403);
      return jsonResponse({ rejected: true });
    }

    if (resource === "nurses" && action === "remove") {
      if (reason.length < 3) {
        return jsonResponse({ error: "A removal reason is required" }, 400);
      }
      const { error } = await client.rpc("remove_hospital_nurse", {
        target_nurse_id: targetId,
        reason,
      });
      if (error) return jsonResponse({ error: error.message }, 403);
      return jsonResponse({ removed: true });
    }

    return jsonResponse({ error: "Unknown hospital portal action" }, 404);
  }

  return jsonResponse({ error: "Method not allowed" }, 405);
});
