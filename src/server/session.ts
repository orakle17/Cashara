import "server-only";
import { redirect } from "next/navigation";
import { createUserClient } from "@/server/supabase/server";
import { readAuthEnv } from "@/server/supabase/env";

/** The signed-in person, or null. Checked with Supabase, not just the cookie. */
export async function getSignedInUser() {
  if (!readAuthEnv()) return null;
  const supabase = await createUserClient();
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
}

export async function requireUser() {
  const user = await getSignedInUser();
  if (!user) redirect("/sign-in");
  return user;
}
