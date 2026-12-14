// Supabase Edge Function: public-prescription
// Public (no-login) prescription lookup wrapper with IP rate limiting via get_public_prescription RPC.
// Returns ONLY hospital, doctor, date, medicines table, instructions, patient FIRST NAME and AGE.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

function buildCorsHeaders(req: Request): Record<string, string> {
  const allowedOrigin = Deno.env.get("APP_URL") || "*";
  const origin = req.headers.get("Origin") || "";
  const allowOrigin =
    allowedOrigin === "*"
      ? "*"
      : origin === allowedOrigin
        ? origin
        : allowedOrigin;
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Headers": "apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Vary": "Origin",
  };
}

function getCallerIp(req: Request): string {
  const cf = req.headers.get("cf-connecting-ip");
  if (cf && cf.trim()) return cf.trim();
  const xff = req.headers.get("x-forwarded-for");
  if (xff && xff.trim()) return xff.split(",")[0].trim();
  const realIp = req.headers.get("x-real-ip");
  if (realIp && realIp.trim()) return realIp.trim();
  return "unknown";
}

Deno.serve(async (req: Request) => {
  const corsHeaders = buildCorsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "GET" && req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");

  if (!supabaseUrl || !supabaseAnonKey) {
    return new Response(JSON.stringify({ error: "Server configuration missing" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  let token = "";
  if (req.method === "GET") {
    const url = new URL(req.url);
    token = url.searchParams.get("token") || "";
  } else {
    try {
      const payload = (await req.json()) as { token?: string };
      token = payload?.token || "";
    } catch {
      token = "";
    }
  }

  const callerIp = getCallerIp(req);
  const anonClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        "x-forwarded-for": callerIp,
        "x-real-ip": callerIp,
      },
    },
  });

  const { data, error } = await anonClient.rpc("get_public_prescription", {
    input_token: token,
  });

  if (error) {
    return new Response(
      JSON.stringify({ found: false, rate_limited: false, reason: "not_found" }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const result = data as { found?: boolean; rate_limited?: boolean };
  const status = result?.rate_limited ? 429 : 200;

  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
