import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./database.types";
import { authEnvOrThrow } from "./env";

/**
 * Supabase client acting as the signed-in person. Row-level security applies, so it can
 * only ever see that person's own rows.
 */
export async function createUserClient() {
  const env = authEnvOrThrow();
  const cookieStore = await cookies();
  return createServerClient<Database>(env.supabaseUrl, env.publishableKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          for (const { name, value, options } of toSet) cookieStore.set(name, value, options);
        } catch {
          // Called from a Server Component, where cookies can't be set. The proxy refreshes them.
        }
      },
    },
  });
}
