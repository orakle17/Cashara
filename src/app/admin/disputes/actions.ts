"use server";

import { revalidatePath } from "next/cache";
import { isDisputeStatus, teamNextSteps } from "@/domain/disputes/status";
import { getAdapters } from "@/server/adapters";
import { loadDisputeDetail } from "@/server/admin/disputes";
import { canEditDisputes, requireStaff } from "@/server/admin/staff";
import { createAdminClient } from "@/server/supabase/admin";

export interface UpdateState {
  error?: string;
  done?: string;
}

const MESSAGE_MAX = 600;

/** Moves a dispute on a step and/or sends the person a message. Sending to CRC goes through the bureau adapter. */
export async function updateDispute(
  disputeId: string,
  _prev: UpdateState,
  form: FormData,
): Promise<UpdateState> {
  const staff = await requireStaff();
  if (!canEditDisputes(staff.role)) return { error: "Reviewers can look but not change disputes." };
  const detail = await loadDisputeDetail(disputeId);
  if (!detail) return { error: "We couldn't find this dispute. Go back to the list." };

  const step = String(form.get("status") ?? "");
  const message = String(form.get("message") ?? "").trim();
  let reference = String(form.get("reference") ?? "").trim();
  const nextStatus = step && step !== "same" ? step : null;
  if (
    nextStatus &&
    (!isDisputeStatus(nextStatus) || !teamNextSteps(detail.status).includes(nextStatus))
  ) {
    return { error: "That step isn't possible from here. Refresh to see the latest step." };
  }
  if (message.length > MESSAGE_MAX)
    return { error: `Keep the message under ${MESSAGE_MAX} characters.` };
  if (reference.length > 80) return { error: "The CRC reference is too long." };
  if (!nextStatus && !message && !reference)
    return { error: "Choose a step, write a message or add a reference." };

  if (nextStatus === "sent_to_bureau") {
    if (!detail.consent || detail.consent.withdrawnAt) {
      return {
        error: "The person's consent to send this to CRC isn't current, so it can't be sent.",
      };
    }
    if (!("text" in detail.letter)) return { error: detail.letter.missing };
    try {
      const receipt = await getAdapters().bureau.submitDispute({
        consent: {
          id: detail.consent.id,
          type: "dispute_to_crc",
          wordingVersion: detail.consent.version,
          grantedAt: detail.consent.grantedAt,
          withdrawnAt: detail.consent.withdrawnAt,
        },
        letter: detail.letter.text,
      });
      if (!reference) reference = receipt.reference;
    } catch {
      return { error: "We couldn't send this to CRC. Nothing has changed: try again in a minute." };
    }
  }

  const { error } = await createAdminClient().rpc("staff_update_dispute", {
    p_staff_user_id: staff.userId,
    p_dispute_id: disputeId,
    p_status: nextStatus,
    p_message: message || null,
    p_bureau_reference: reference || null,
  });
  if (error) {
    return { error: "We couldn't save that. Refresh to see the latest step, then try again." };
  }
  revalidatePath(`/admin/disputes/${disputeId}`);
  return { done: nextStatus ? "Saved. The person can see the new step." : "Saved." };
}

export async function addNote(
  disputeId: string,
  _prev: UpdateState,
  form: FormData,
): Promise<UpdateState> {
  const staff = await requireStaff();
  if (!canEditDisputes(staff.role)) return { error: "Reviewers can't add notes." };
  const note = String(form.get("note") ?? "").trim();
  if (!note) return { error: "Write a note first." };
  if (note.length > 2000) return { error: "Keep notes under 2,000 characters." };
  const { error } = await createAdminClient().rpc("staff_add_dispute_note", {
    p_staff_user_id: staff.userId,
    p_dispute_id: disputeId,
    p_note: note,
  });
  if (error) return { error: "We couldn't save the note. Try again in a minute." };
  revalidatePath(`/admin/disputes/${disputeId}`);
  return { done: "Note saved. Only the team can see it." };
}
