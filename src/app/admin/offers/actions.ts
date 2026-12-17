"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { readPartnerForm, readProductForm, type Errors } from "@/domain/offers/admin-forms";
import { isHandoffStatus } from "@/domain/offers/handoff";
import { parseNaira } from "@/domain/pilot/entry";
import { canEditDisputes, requireStaff, type Staff } from "@/server/admin/staff";
import { createAdminClient } from "@/server/supabase/admin";
import type { Json } from "@/server/supabase/database.types";

export interface FormState {
  values?: Record<string, string>;
  errors?: Errors;
  error?: string;
  done?: string;
}

const isId = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

async function audit(staff: Staff, action: string, table: string, id: string | null) {
  await createAdminClient().from("audit_log").insert({
    actor: staff.userId,
    actor_role: staff.role,
    action,
    target_table: table,
    target_id: id,
  });
}

function values(form: FormData): Record<string, string> {
  return Object.fromEntries(
    [...form.entries()].filter(([, v]) => typeof v === "string") as Array<[string, string]>,
  );
}

/** Partners and products: administrators only. */
export async function savePartner(
  id: string | null,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const staff = await requireStaff();
  const v = values(form);
  if (staff.role !== "administrator")
    return { values: v, error: "Only administrators can change partners." };
  const read = readPartnerForm(v);
  if (!read.ok) return { values: v, errors: read.errors, error: "Some details need fixing." };
  const admin = createAdminClient();
  const result =
    id && isId(id)
      ? await admin.from("partners").update(read.row).eq("id", id).select("id").single()
      : await admin.from("partners").insert(read.row).select("id").single();
  if (result.error || !result.data)
    return { values: v, error: "We couldn't save that. Try again in a minute." };
  await audit(staff, id ? "update_partner" : "create_partner", "partners", result.data.id);
  revalidatePath("/admin/offers");
  redirect("/admin/offers?saved=partner");
}

export async function saveProduct(
  id: string | null,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const staff = await requireStaff();
  const v = values(form);
  if (staff.role !== "administrator")
    return { values: v, error: "Only administrators can change products." };
  const read = readProductForm(v);
  if (!read.ok) return { values: v, errors: read.errors, error: "Some details need fixing." };
  const admin = createAdminClient();
  const { data: partner } = await admin
    .from("partners")
    .select("is_example")
    .eq("id", read.row.partner_id)
    .maybeSingle();
  if (!partner) return { values: v, errors: { partner_id: "Choose the partner." } };
  const row = {
    ...read.row,
    rules: JSON.parse(JSON.stringify(read.row.rules)) as Json,
    is_example: partner.is_example,
  };
  const result =
    id && isId(id)
      ? await admin.from("products").update(row).eq("id", id).select("id").single()
      : await admin.from("products").insert(row).select("id").single();
  if (result.error || !result.data)
    return { values: v, error: "We couldn't save that. Check the numbers and try again." };
  await audit(staff, id ? "update_product" : "create_product", "products", result.data.id);
  revalidatePath("/admin/offers");
  redirect(`/admin/offers/product/${result.data.id}?saved=1`);
}

/** Records what a partner said about a hand-off, until partners report back themselves. */
export async function updateHandoff(
  referralId: string,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const staff = await requireStaff();
  if (!canEditDisputes(staff.role))
    return { error: "Reviewers can look but not change hand-offs." };
  const status = String(form.get("status") ?? "");
  const fee = String(form.get("fee") ?? "").trim();
  const feeAmount = fee ? parseNaira(fee) : null;
  if (fee && feeAmount === null) return { error: "Type the fee in naira, or leave it empty." };
  const ref = String(form.get("partner_reference") ?? "")
    .trim()
    .slice(0, 80);
  const { error } = await createAdminClient().rpc("staff_update_handoff", {
    p_staff_user_id: staff.userId,
    p_referral_id: referralId,
    p_status: isHandoffStatus(status) ? status : null,
    p_partner_reference: ref || null,
    p_fee_amount: feeAmount,
  });
  if (error) return { error: "That step isn't possible from here. Refresh to see the latest." };
  revalidatePath("/admin/offers/handoffs");
  return { done: "Saved. The person can see it under Offers." };
}

/** Tells everyone on the credit builder waiting list, once a real partner's builder is live. */
export async function notifyWaitlist(): Promise<FormState> {
  const staff = await requireStaff();
  if (staff.role !== "administrator") return { error: "Only administrators can do this." };
  const { data, error } = await createAdminClient().rpc("staff_notify_waitlist", {
    p_staff_user_id: staff.userId,
  });
  if (error) {
    return {
      error:
        "There's no credit builder from a real (active) partner yet. Add one, switch it on, then try again.",
    };
  }
  revalidatePath("/admin/offers");
  return { done: `Done. ${data} ${data === 1 ? "person was" : "people were"} told in the app.` };
}
