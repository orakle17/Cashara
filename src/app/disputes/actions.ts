"use server";

import { getMessages } from "@/server/i18n";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { disputeConsentText, disputeConsentVersion } from "@/content/legal";
import { isReasonFor, noteProblem, type RecordKind } from "@/domain/disputes/reasons";
import { identityNumberInfo } from "@/lib/identity-number";
import { hasIdentityNumber, loadIdType, loadRecord } from "@/server/disputes";
import { consentContext } from "@/server/request-info";
import { requireUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";

export interface DisputeFormState {
  reason?: string;
  note?: string;
  error?: string;
  errors?: { reason?: string; note?: string };
}

/** Saves the dispute and the consent to send it to CRC, together (public.raise_dispute). */
export async function raiseDispute(
  kind: RecordKind,
  recordId: string,
  _prev: DisputeFormState,
  form: FormData,
): Promise<DisputeFormState> {
  await requireUser();
  const reason = String(form.get("reason") ?? "");
  const note = String(form.get("note") ?? "").trim();
  const kept = { reason, note };
  const supabase = await createUserClient();
  const idType = await loadIdType(supabase);
  const all = await getMessages();
  const m = all.disputeForm.errors;

  const errors: DisputeFormState["errors"] = {};
  if (!isReasonFor(kind, reason)) errors.reason = m.reason;
  const problem = noteProblem(note, identityNumberInfo(idType).short, all.disputes);
  if (problem) errors.note = problem;
  if (errors.reason || errors.note) return { ...kept, errors };

  const record = await loadRecord(supabase, kind, recordId);
  if (!record) {
    return {
      ...kept,
      error: m.notFound,
    };
  }
  const { ip, device } = await consentContext();
  const version = disputeConsentVersion(await hasIdentityNumber(supabase));
  const { data: disputeId, error } = await supabase.rpc("raise_dispute", {
    p_report_account_id: kind === "account" ? record.id : null,
    p_report_enquiry_id: kind === "search" ? record.id : null,
    p_reason: reason,
    p_note: note || null,
    p_wording_version: version,
    p_wording_text: disputeConsentText(idType, version),
    p_ip: ip,
    p_device: device,
  });
  if (error?.code === "P0429") {
    return {
      ...kept,
      error: m.tooMany,
    };
  }
  if (error?.code === "23505") {
    return {
      ...kept,
      error: m.alreadyOpen,
    };
  }
  if (error || !disputeId) return { ...kept, error: m.tryAgain };
  revalidatePath("/report");
  redirect(`/report?tab=disputes&open=${disputeId}`);
}

/** Withdraws a dispute before it goes to CRC (public.withdraw_dispute). */
export async function withdrawDispute(disputeId: string): Promise<void> {
  await requireUser();
  const supabase = await createUserClient();
  const { error } = await supabase.rpc("withdraw_dispute", { p_dispute_id: disputeId });
  revalidatePath("/report");
  redirect(`/report?tab=disputes&open=${disputeId}${error ? "&problem=withdraw" : ""}`);
}
