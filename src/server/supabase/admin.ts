import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { authEnvOrThrow } from "./env";

/**
 * Supabase client with the secret key: bypasses row-level security. Server-only, and only
 * for writes a person can't make themselves (identity checks, credit reports) and team-only
 * tables. Never pass it to a client component.
 */
export function createAdminClient() {
  const env = authEnvOrThrow();
  return createClient<Database>(env.supabaseUrl, env.secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
