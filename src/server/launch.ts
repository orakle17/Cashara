import "server-only";
import {
  CURRENT_DISPUTE_CONSENT,
  CURRENT_HANDOFF_CONSENT,
  CURRENT_PREAPPROVAL_CONSENT,
  CURRENT_PILOT_SHARE_CONSENT,
  CURRENT_REPORT_PULL_CONSENT,
  COMPANY_NAME,
  PRIVACY_NOTICE_VERSION,
  SHARED_REPORT_DISPUTE_CONSENT,
} from "@/content/legal";
import { LETTER_TEMPLATE_VERSION } from "@/domain/disputes/letter";
import { isOpenForPeople, launchChecks, type LaunchCheck } from "@/domain/launch/checks";
import type { Features } from "@/domain/features/switches";
import { getConfig } from "@/server/adapters";
import { getFeatures } from "@/server/features";
import { createAdminClient } from "@/server/supabase/admin";
import { readAuthEnv } from "@/server/supabase/env";

export interface LaunchStatus {
  checks: LaunchCheck[];
  open: boolean;
  confirmations: Map<string, { note: string; confirmedAt: string; by: string }>;
}

/** The wording people see now, by name and version (approved versions don't end in -draft). */
export function wordingInUse(features: Features): Record<string, string> {
  const upload = getConfig().reportRoutes.includes("upload");
  return {
    "report-pull consent": CURRENT_REPORT_PULL_CONSENT,
    "dispute consent": CURRENT_DISPUTE_CONSENT,
    ...(upload
      ? {
          "dispute consent (shared report)": SHARED_REPORT_DISPUTE_CONSENT,
          "report-sharing consent": CURRENT_PILOT_SHARE_CONSENT,
        }
      : {}),
    ...(features.offers ? { "going-to-a-partner consent": CURRENT_HANDOFF_CONSENT } : {}),
    ...(features.preapproval ? { "lender check consent": CURRENT_PREAPPROVAL_CONSENT } : {}),
    "privacy notice": PRIVACY_NOTICE_VERSION,
    "letter to CRC": LETTER_TEMPLATE_VERSION,
  };
}

/** Every launch check, read fresh from settings and the database. */
export async function loadLaunchStatus(): Promise<LaunchStatus> {
  const config = getConfig();
  const admin = createAdminClient();
  const [settings, staff, confirmations, features] = await Promise.all([
    admin.from("app_settings").select("key, value").like("key", "retention.%"),
    admin.from("staff_members").select("id, display_name, role, active"),
    admin.from("launch_confirmations").select("key, note, confirmed_at, confirmed_by"),
    getFeatures(),
  ]);
  if (settings.error || staff.error || confirmations.error) {
    throw new Error("Couldn't read the launch checks");
  }
  const names = new Map((staff.data ?? []).map((m) => [m.id, m.display_name]));
  const confirmed = new Map(
    (confirmations.data ?? []).map((c) => [
      c.key,
      { note: c.note, confirmedAt: c.confirmed_at, by: names.get(c.confirmed_by) ?? "Team member" },
    ]),
  );
  const checks = launchChecks({
    config,
    features,
    companyName: COMPANY_NAME,
    wordingVersions: wordingInUse(features),
    retention: Object.fromEntries(
      (settings.data ?? [])
        .filter((r) => r.key !== "retention.example_sms_days")
        .map((r) => [r.key, r.value]),
    ),
    editors: (staff.data ?? []).filter(
      (m) => m.active && (m.role === "support" || m.role === "administrator"),
    ).length,
    confirmed: new Set(confirmed.keys()),
  });
  return { checks, open: isOpenForPeople(config, checks), confirmations: confirmed };
}

let cache: { open: boolean; at: number } | undefined;

/**
 * Whether real people may sign up. Test builds always may; the live app only once every
 * launch check passes. Read at most once a minute.
 */
export async function isOpenForSignUp(): Promise<boolean> {
  const config = getConfig();
  if (config.environment === "test") return true;
  if (!readAuthEnv()) return false;
  if (cache && Date.now() - cache.at < 60_000) return cache.open;
  try {
    const { open } = await loadLaunchStatus();
    cache = { open, at: Date.now() };
    return open;
  } catch {
    return false;
  }
}
