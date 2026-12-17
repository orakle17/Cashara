"use server";

import { redirect } from "next/navigation";
import { CURRENT_REPORT_PULL_CONSENT, reportPullConsentText } from "@/content/legal";
import {
  identityResultMessage,
  validateIdentityForm,
  type IdentityFormErrors,
} from "@/lib/identity-form";
import { lastFour } from "@/lib/identity-number";
import { normalisePhone } from "@/lib/format";
import { getAdapters, getConfig } from "@/server/adapters";
import type { ConsentRecord } from "@/server/consent";
import { notifyReportChange } from "@/server/notifications";
import { loadLatestReport, saveBureauResult } from "@/server/reports";
import { consentContext } from "@/server/request-info";
import { rebuildTips } from "@/server/tips";
import { hashIdentityNumber } from "@/server/security/identity-hash";
import { requireUser } from "@/server/session";
import { createAdminClient } from "@/server/supabase/admin";
import { authEnvOrThrow } from "@/server/supabase/env";

export interface IdentityState {
  fullName: string;
  error?: string;
  errors?: IdentityFormErrors;
}

const TRY_AGAIN =
  "We couldn't finish just now. Your details are safe: please try again in a minute.";

/**
 * Checks identity, records consent with its exact wording, pulls the report through the
 * bureau adapter and saves it. The full identity number lives only in this request.
 */
export async function completeIdentity(
  _prev: IdentityState,
  form: FormData,
): Promise<IdentityState> {
  const user = await requireUser();
  const { identityNumber: idType } = getConfig();
  const fullNameTyped = String(form.get("fullName") ?? "");
  const checked = validateIdentityForm(
    {
      fullName: fullNameTyped,
      idNumber: String(form.get("idNumber") ?? ""),
      consent: form.get("consent") === "yes",
    },
    idType,
  );
  if (!checked.ok) return { fullName: fullNameTyped, errors: checked.errors };

  const phone = normalisePhone(user.phone ?? "");
  if (!phone)
    return {
      fullName: fullNameTyped,
      error: "We couldn't read your phone number. Sign out and sign in again.",
    };

  const env = authEnvOrThrow();
  const admin = createAdminClient();
  const { identity, bureau } = getAdapters();

  // 1. Is it really them?
  let result;
  try {
    result = await identity.verify({
      idType,
      idNumber: checked.digits,
      fullName: checked.fullName,
      phoneE164: phone,
    });
  } catch {
    return { fullName: fullNameTyped, error: TRY_AGAIN };
  }
  const idHash = hashIdentityNumber(idType, checked.digits, env.idHashPepper);
  if (result.status !== "verified") {
    await admin.from("identity_checks").insert({
      user_id: user.id,
      provider: identity.provider,
      status: result.status,
      id_type: idType,
      id_last4: lastFour(checked.digits),
      name_match: result.nameMatch,
      checked_at: result.checkedAt,
    });
    return {
      fullName: fullNameTyped,
      errors: { idNumber: identityResultMessage(result.status, idType) },
    };
  }

  // 2. One account per identity number.
  const { data: existing } = await admin
    .from("identity_checks")
    .select("user_id")
    .eq("id_type", idType)
    .eq("id_hash", idHash)
    .eq("status", "verified")
    .maybeSingle();
  if (existing && existing.user_id !== user.id) {
    return {
      fullName: fullNameTyped,
      errors: {
        idNumber: `This ${idType.toUpperCase()} is already linked to another Cashara account. If that's you, sign in with the phone number you used then.`,
      },
    };
  }
  if (!existing) {
    const { error } = await admin.from("identity_checks").insert({
      user_id: user.id,
      provider: identity.provider,
      status: "verified",
      id_type: idType,
      id_hash: idHash,
      id_last4: lastFour(checked.digits),
      name_match: result.nameMatch,
      checked_at: result.checkedAt,
    });
    if (error) return { fullName: fullNameTyped, error: TRY_AGAIN };
  }
  const { error: profileError } = await admin
    .from("profiles")
    .upsert({ user_id: user.id, full_name: checked.fullName, phone }, { onConflict: "user_id" });
  if (profileError) return { fullName: fullNameTyped, error: TRY_AGAIN };

  // 3. Record consent with the exact wording shown, then pull the report with it.
  const { ip, device } = await consentContext();
  const grantedAt = new Date().toISOString();
  const wordingText = reportPullConsentText(idType, CURRENT_REPORT_PULL_CONSENT);
  const { data: consentRow, error: consentError } = await admin
    .from("consents")
    .insert({
      user_id: user.id,
      type: "credit_report_pull",
      wording_version: CURRENT_REPORT_PULL_CONSENT,
      wording_text: wordingText,
      granted_at: grantedAt,
      ip,
      device,
    })
    .select("id")
    .single();
  if (consentError || !consentRow) return { fullName: fullNameTyped, error: TRY_AGAIN };

  const consent: ConsentRecord = {
    id: consentRow.id,
    type: "credit_report_pull",
    wordingVersion: CURRENT_REPORT_PULL_CONSENT,
    grantedAt,
    withdrawnAt: null,
  };
  try {
    const pulled = await bureau.pullReport({
      subject: {
        person: { idType, idNumber: checked.digits, fullName: checked.fullName, phoneE164: phone },
      },
      consent,
    });
    const before = await loadLatestReport(admin, user.id);
    await saveBureauResult(admin, user.id, pulled, env.reportEncryptionKey);
    // A report replacing an earlier one (after turning the consent back on): say what changed.
    if (before) {
      await notifyReportChange(
        admin,
        user.id,
        before.status === "found" ? before.report : null,
        pulled.status === "found" ? pulled.report : null,
      ).catch(() => undefined);
    }
    // Tips are rebuilt on the Tips page too, so a hiccup here shouldn't block sign-up.
    await rebuildTips(admin, user.id).catch(() => undefined);
  } catch {
    return { fullName: fullNameTyped, error: TRY_AGAIN };
  }
  redirect("/home");
}
