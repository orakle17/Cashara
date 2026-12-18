"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { readGuideForm } from "@/domain/guides/format";
import { requireStaff } from "@/server/admin/staff";
import { createAdminClient } from "@/server/supabase/admin";
import type { FormState } from "../offers/actions";

const isId = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

/** Add or change a guide. Administrators only; every change goes in the audit log. */
export async function saveGuide(
  id: string | null,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const staff = await requireStaff();
  const v = Object.fromEntries(
    [...form.entries()].filter(([, x]) => typeof x === "string") as Array<[string, string]>,
  );
  if (staff.role !== "administrator")
    return { values: v, error: "Only administrators can change guides." };
  const read = readGuideForm(v);
  if (!read.ok) return { values: v, errors: read.errors, error: "Some details need fixing." };

  const admin = createAdminClient();
  const { data: member } = await admin
    .from("staff_members")
    .select("id")
    .eq("user_id", staff.userId)
    .maybeSingle();
  const row = { ...read.row, updated_by: member?.id ?? null };
  const result =
    id && isId(id)
      ? await admin.from("guides").update(row).eq("id", id).select("id").single()
      : await admin.from("guides").insert(row).select("id").single();
  if (result.error || !result.data) {
    const taken = result.error?.code === "23505";
    return {
      values: v,
      errors: taken
        ? { slug: "Another guide in this language already uses this address." }
        : undefined,
      error: taken ? "Some details need fixing." : "We couldn't save that. Try again in a minute.",
    };
  }
  await admin.from("audit_log").insert({
    actor: staff.userId,
    actor_role: staff.role,
    action: id ? "update_guide" : "create_guide",
    target_table: "guides",
    target_id: result.data.id,
  });
  revalidatePath("/guides");
  revalidatePath("/admin/guides");
  redirect(`/admin/guides/${result.data.id}?saved=1`);
}
