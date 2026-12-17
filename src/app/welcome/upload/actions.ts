"use server";

import { redirect } from "next/navigation";
import { CURRENT_PILOT_SHARE_CONSENT, pilotShareConsentText } from "@/content/legal";
import { filesProblem } from "@/domain/pilot/files";
import { normalisePhone } from "@/lib/format";
import { getConfig } from "@/server/adapters";
import { isInProgress, loadLatestUpload, removePilotFiles, storePilotFiles } from "@/server/pilot";
import { consentContext } from "@/server/request-info";
import { requireUser } from "@/server/session";
import { createAdminClient } from "@/server/supabase/admin";
import { createUserClient } from "@/server/supabase/server";

export interface UploadState {
  fullName: string;
  error?: string;
  errors?: { fullName?: string; files?: string; consent?: string };
}

const TRY_AGAIN =
  "We couldn't send your report just now. Nothing was shared: please try again in a minute.";

/** Checks the file really is what it says: a PDF or a photo. */
function looksRight(type: string, bytes: Buffer): boolean {
  const head = bytes.subarray(0, 12);
  if (type === "application/pdf") return head.subarray(0, 4).toString("latin1") === "%PDF";
  if (type === "image/jpeg") return head[0] === 0xff && head[1] === 0xd8;
  if (type === "image/png")
    return head.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  if (type === "image/webp") {
    return (
      head.subarray(0, 4).toString("latin1") === "RIFF" &&
      head.subarray(8, 12).toString("latin1") === "WEBP"
    );
  }
  return false;
}

/**
 * The person shares the self-enquiry report they got from CRC. The files are encrypted and
 * stored; the upload and its consent are saved together (public.start_pilot_upload).
 */
export async function uploadReport(_prev: UploadState, form: FormData): Promise<UploadState> {
  const user = await requireUser();
  const fullName = String(form.get("fullName") ?? "")
    .trim()
    .replace(/\s+/g, " ");
  if (!getConfig().reportRoutes.includes("upload")) {
    return {
      fullName,
      error: "Uploading a report isn't available any more. Go back and use your details instead.",
    };
  }
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  const errors: UploadState["errors"] = {};
  if (fullName.length < 2 || fullName.length > 120)
    errors.fullName = "Type your full name, as it's written on the report.";
  const problem = filesProblem(files.map((f) => ({ type: f.type, size: f.size })));
  if (problem) errors.files = problem;
  if (form.get("consent") !== "yes")
    errors.consent = "Tick the box to agree, so we can read your report.";
  if (errors.fullName || errors.files || errors.consent) return { fullName, errors };

  const supabase = await createUserClient();
  const pending = await loadLatestUpload(supabase);
  if (pending && isInProgress(pending.status)) redirect("/welcome/waiting");

  const contents = await Promise.all(
    files.map(async (f) => ({ type: f.type, bytes: Buffer.from(await f.arrayBuffer()) })),
  );
  if (contents.some((c) => !looksRight(c.type, c.bytes))) {
    return {
      fullName,
      errors: { files: "One of the files couldn't be opened. Choose the PDF or photos again." },
    };
  }

  let stored;
  try {
    stored = await storePilotFiles(user.id, contents);
  } catch {
    return { fullName, error: TRY_AGAIN };
  }
  const { ip, device } = await consentContext();
  const { error } = await supabase.rpc("start_pilot_upload", {
    p_full_name: fullName,
    p_files: stored.map((f) => ({ ...f })),
    p_wording_version: CURRENT_PILOT_SHARE_CONSENT,
    p_wording_text: pilotShareConsentText(),
    p_ip: ip,
    p_device: device,
  });
  if (error) {
    await removePilotFiles(stored.map((f) => f.path)).catch(() => undefined);
    return { fullName, error: TRY_AGAIN };
  }
  // Keep the name for the person's profile, as the identity check does.
  const phone = normalisePhone(user.phone ?? "");
  if (phone) {
    await createAdminClient()
      .from("profiles")
      .upsert({ user_id: user.id, full_name: fullName, phone }, { onConflict: "user_id" });
  }
  redirect("/welcome/waiting");
}
