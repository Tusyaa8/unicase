import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const env = (import.meta as { env?: Record<string, string | undefined> }).env;
const rawUrl = env?.VITE_SUPABASE_URL?.trim() ?? "";
const rawAnonKey = env?.VITE_SUPABASE_ANON_KEY?.trim() ?? "";

function isValidSupabaseConfig(url: string, key: string): boolean {
  if (!url || !key) return false;
  if (url === "MY_SUPABASE_URL" || key === "MY_SUPABASE_ANON_KEY") return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export const isSupabaseConfigured = isValidSupabaseConfig(rawUrl, rawAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;
