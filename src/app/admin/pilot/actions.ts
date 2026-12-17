"use server";

import { revalidatePath } from "next/cache";
import { checkEntry, lagosToday, normaliseEntry, type EntryErrors } from "@/domain/pilot/entry";
import type { BureauResult } from "@/server/adapters/bureau/types";
import { loadUploadDetail, staffMemberId } from "@/server/admin/pilot";
import { canEditDisputes, requireStaff } from "@/server/admin/staff";
import { notifyReportChange } from "@/server/notifications";
import { loadLatestReport, saveBureauResult } from "@/server/reports";
import { createAdminClient } from "@/server/supabase/admin";
import { authEnvOrThrow } from "@/server/supabase/env";
import { rebuildTips } from "@/server/tips";

export interface PilotActionState {
  error?: string;
  done?: string;
  errors?: EntryErrors;
}

const NOT_ALLOWED = "Reviewers can look but not enter or publish reports.";

/** Saves the typed-in entry; "submit" checks it and sends it to a second team member. */
export async function saveEntry(
  uploadId: string,
  _prev: PilotActionState,
  form: FormData,
): Promise<PilotActionState> {
  const staff = await requireStaff();
  if (!canEditDisputes(staff.role)) return { error: NOT_ALLOWED };
  let raw: unknown;
  try {
    raw = JSON.parse(String(form.get("entry") ?? "null"));
  } catch {
    return { error: "We couldn't read the form. Refresh the page and try again." };
  }
  const entry = normaliseEntry(raw);
  const submit = form.get("intent") === "submit";
  if (submit) {
    const checked = checkEntry(entry, lagosToday());
    if (!checked.ok) {
      return { errors: checked.errors, error: "Some details need fixing. They're marked below." };
    }
  }
  const { error } = await createAdminClient().rpc("staff_save_pilot_entry", {
    p_staff_user_id: staff.userId,
    p_upload_id: uploadId,
    p_entry: JSON.parse(JSON.stringify(entry)),
    p_submit: submit,
  });
  if (error) return { error: "We couldn't save that. Refresh to see the latest, then try again." };
  revalidatePath(`/admin/pilot/${uploadId}`);
  return {
    done: submit
      ? "Sent for checking. A different team member now checks it and publishes it."
      : "Draft saved.",
  };
}

/**
 * A second team member publishes the checked entry: it's saved into the same tables as a
 * CRC pull (source "pilot_import", linked to the person's consent), then marked published.
 */
export async function publishEntry(uploadId: string): Promise<PilotActionState> {
  const staff = await requireStaff();
  if (!canEditDisputes(staff.role)) return { error: NOT_ALLOWED };
  const detail = await loadUploadDetail(uploadId);
  if (!detail || detail.status !== "checking") {
    return { error: "This report isn't waiting to be checked. Refresh the page." };
  }
  if (detail.enteredBy?.id === (await staffMemberId(staff.userId))) {
    return {
      error: "You typed this one in, so a different team member must check and publish it.",
    };
  }
  if (!detail.consent || detail.consent.withdrawnAt) {
    return { error: "The person withdrew their consent, so this report can't be published." };
  }
  const checked = checkEntry(detail.entry, lagosToday());
  if (!checked.ok)
    return { errors: checked.errors, error: "Some details need fixing. Send it back." };

  const result: BureauResult =
    checked.result.kind === "found"
      ? { status: "found", report: { ...checked.result.report, consentId: detail.consentId } }
      : {
          status: "no_file",
          checkedAt: `${checked.result.reportDate}T11:00:00.000Z`,
          consentId: detail.consentId,
        };
  const admin = createAdminClient();
  const before = await loadLatestReport(admin, detail.userId);
  let reportId: string;
  try {
    reportId = await saveBureauResult(
      admin,
      detail.userId,
      result,
      authEnvOrThrow().reportEncryptionKey,
      "pilot_import",
    );
  } catch {
    return { error: "We couldn't save the report. Nothing was published: try again in a minute." };
  }
  const { error } = await admin.rpc("staff_publish_pilot", {
    p_staff_user_id: staff.userId,
    p_upload_id: uploadId,
    p_report_id: reportId,
  });
  if (error) {
    await admin.from("credit_reports").delete().eq("id", reportId);
    return { error: "We couldn't publish it. Nothing was published: refresh and try again." };
  }
  await rebuildTips(admin, detail.userId).catch(() => undefined);
  // A newer shared report: say what changed. (The first one already says "Your report is ready".)
  if (before?.status === "found" && result.status === "found") {
    await notifyReportChange(admin, detail.userId, before.report, result.report).catch(
      () => undefined,
    );
  }
  revalidatePath(`/admin/pilot/${uploadId}`);
  return { done: "Published. The person can now see their report and tips." };
}

/** Sends the entry back to be corrected, or asks the person for a new file. */
export async function returnUpload(
  uploadId: string,
  to: "entering" | "needs_new_file",
  _prev: PilotActionState,
  form: FormData,
): Promise<PilotActionState> {
  const staff = await requireStaff();
  if (!canEditDisputes(staff.role)) return { error: NOT_ALLOWED };
  const message = String(form.get("message") ?? "").trim();
  if (to === "needs_new_file" && !message) {
    return { error: "Tell the person what's wrong with the file and what to do, in plain words." };
  }
  if (message.length > 600) return { error: "Keep the message under 600 characters." };
  const { error } = await createAdminClient().rpc("staff_return_pilot", {
    p_staff_user_id: staff.userId,
    p_upload_id: uploadId,
    p_to: to,
    p_message: message || null,
  });
  if (error) return { error: "That isn't possible now. Refresh to see the latest." };
  revalidatePath(`/admin/pilot/${uploadId}`);
  return {
    done:
      to === "entering"
        ? "Sent back. Whoever typed it in can now correct it."
        : "Done. The person will see your message and can upload again.",
  };
}
