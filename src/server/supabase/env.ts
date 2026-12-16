import "server-only";

/**
 * Server settings for sign-in and storage. All are secrets or deployment settings kept in
 * Vercel's environment variables (see .env.example). If they aren't set, sign-in is switched
 * off and the app shows a plain message instead, so builds without keys still work.
 */
export interface AuthEnv {
  supabaseUrl: string;
  publishableKey: string;
  secretKey: string;
  idHashPepper: string;
  reportEncryptionKey: string;
}

export function readAuthEnv(env: Record<string, string | undefined> = process.env): AuthEnv | null {
  const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secretKey = env.SUPABASE_SECRET_KEY;
  const idHashPepper = env.CASHARA_ID_HASH_PEPPER;
  const reportEncryptionKey = env.CASHARA_REPORT_ENCRYPTION_KEY;
  if (!supabaseUrl || !publishableKey || !secretKey || !idHashPepper || !reportEncryptionKey)
    return null;
  return { supabaseUrl, publishableKey, secretKey, idHashPepper, reportEncryptionKey };
}

export function authEnvOrThrow(): AuthEnv {
  const env = readAuthEnv();
  if (!env) throw new Error("Sign-in isn't set up on this build yet.");
  return env;
}
