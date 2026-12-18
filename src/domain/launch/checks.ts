/**
 * Launch checks: what must be true before real people can sign up (docs/SPEC.md →
 * Must be confirmed before launch, and Milestone 8). Some are read from settings; the rest
 * are ticked off by an administrator once the lawyer, CRC or the founders confirm them.
 */
import type { AppConfig, Feature, Service } from "@/server/config";

export type LaunchGroup = "Settings" | "Lawyer" | "CRC" | "Founders" | "Security";

export interface LaunchItem {
  key: string;
  group: LaunchGroup;
  label: string;
}

/** Ticked off by an administrator, with a note saying who confirmed it and how. */
export const CONFIRMATIONS: LaunchItem[] = [
  {
    key: "lawyer.identity_number",
    group: "Lawyer",
    label:
      "Whether Cashara may use the BVN (CBN circular of 12 March 2026) or must use the NIN, and the setting matches",
  },
  {
    key: "lawyer.igree",
    group: "Lawyer",
    label: "Whether NIBSS iGree consent applies, and how it fits sign-up",
  },
  {
    key: "lawyer.id_storage",
    group: "Lawyer",
    label: "Whether the coded fingerprint and last 4 digits must be stored in Nigeria",
  },
  {
    key: "lawyer.consent_wording",
    group: "Lawyer",
    label:
      "Every consent, the privacy notice and the letter to CRC approved (new wording versions added)",
  },
  {
    key: "lawyer.data_location",
    group: "Lawyer",
    label: "Storing data outside Nigeria allowed, with the safeguards in place",
  },
  {
    key: "lawyer.retention",
    group: "Lawyer",
    label: "How long each kind of data is kept (also entered as settings)",
  },
  {
    key: "lawyer.tips_advice",
    group: "Lawyer",
    label: "Whether tips need any wording so they don't count as regulated financial advice",
  },
  {
    key: "lawyer.dispute_authority",
    group: "Lawyer",
    label: "Whether CRC needs a signed authorisation to accept disputes Cashara raises",
  },
  {
    key: "crc.agreement",
    group: "CRC",
    label: "CRC agreement signed: access route, data format, refresh limits and price",
  },
  {
    key: "crc.identifiers",
    group: "CRC",
    label:
      "Which identifiers CRC accepts to find a report (BVN, NIN, or name, date of birth and phone)",
  },
  {
    key: "crc.reference",
    group: "CRC",
    label: "How to request a person's updated report each month without their full BVN or NIN",
  },
  {
    key: "founders.domain",
    group: "Founders",
    label: "cashara.ng (or the chosen domain) points to the live app",
  },
  {
    key: "founders.work_emails",
    group: "Founders",
    label: "Team accounts on work emails; test accounts with personal emails switched off",
  },
  {
    key: "founders.support",
    group: "Founders",
    label: "Who handles disputes and support, and how people contact Cashara (in Settings)",
  },
  {
    key: "founders.pilot_test",
    group: "Founders",
    label: "Pilot upload flow tested on a phone, including second-person publishing",
  },
  {
    key: "founders.guides",
    group: "Founders",
    label:
      "Money guides read and approved (Team admin → Guides); the lawyer has seen Borrowing safely",
  },
  {
    key: "founders.pidgin",
    group: "Founders",
    label:
      "Pidgin checked by a fluent reader (name them in the note); only then switch Pidgin on in Team admin → Switches",
  },
  {
    key: "security.leaked_passwords",
    group: "Security",
    label: "Leaked-password protection on in Supabase Auth",
  },
  {
    key: "security.backups",
    group: "Security",
    label: "Daily backups on, and a restore tested on the live database",
  },
  {
    key: "security.outside_test",
    group: "Security",
    label: "Outside security test done, or a decision recorded not to",
  },
  {
    key: "security.keys",
    group: "Security",
    label: "Live keys made fresh for the live database (not copied from testing)",
  },
];

/** Services every sign-up needs, and which service each partner feature uses. */
const CORE_SERVICES: Service[] = ["sms", "identity", "bureau"];
const FEATURE_SERVICE: Record<Feature, Service | null> = {
  credit_builder: "offers",
  offers: "offers",
  preapproval: "preapproval",
  payments: "payments",
  pidgin: null,
};

export interface LaunchInput {
  config: AppConfig;
  /** Partner features switched on in Team admin → Switches. */
  features: Record<Feature, boolean>;
  companyName: string;
  /** Wording now shown to people: name → version (draft versions end in "-draft"). */
  wordingVersions: Record<string, string>;
  /** Retention settings: key → months/years, or null if not set. */
  retention: Record<string, unknown>;
  /** Active team members who can enter and publish (support or administrator). */
  editors: number;
  /** Keys of CONFIRMATIONS an administrator has ticked off. */
  confirmed: Set<string>;
}

export interface LaunchCheck extends LaunchItem {
  ok: boolean;
  detail?: string;
  /** Ticked by hand (CONFIRMATIONS), rather than read from settings. */
  manual: boolean;
}

export function launchChecks(input: LaunchInput): LaunchCheck[] {
  const { config } = input;
  const auto = (key: string, label: string, ok: boolean, detail?: string): LaunchCheck => ({
    key,
    group: "Settings",
    label,
    ok,
    detail: ok ? undefined : detail,
    manual: false,
  });
  const mockCore = CORE_SERVICES.filter((s) => config.providers[s] === "mock");
  const mockFeatures = (Object.keys(FEATURE_SERVICE) as Feature[]).filter((f) => {
    const service = FEATURE_SERVICE[f];
    return input.features[f] && service !== null && config.providers[service] === "mock";
  });
  const drafts = Object.entries(input.wordingVersions).filter(([, v]) => v.endsWith("-draft"));
  const unsetRetention = Object.entries(input.retention).filter(
    ([, v]) => v === null || v === undefined,
  );

  const checks: LaunchCheck[] = [
    auto(
      "settings.environment",
      "This is the live app (CASHARA_ENVIRONMENT=live)",
      config.environment === "live",
      "Set CASHARA_ENVIRONMENT=live in Vercel's Production settings only.",
    ),
    auto(
      "settings.real_services",
      "Real SMS, identity check and CRC connections switched on",
      mockCore.length === 0,
      `Still on the mock: ${mockCore.join(", ")}.`,
    ),
    auto(
      "settings.partner_features",
      "No partner feature shows example data to real people",
      mockFeatures.length === 0,
      `Switch these off in Team admin → Switches until their partner signs: ${mockFeatures.join(", ")}.`,
    ),
    auto(
      "settings.report_routes",
      "Reports come from CRC only (no uploads)",
      config.reportRoutes.length === 1 && config.reportRoutes[0] === "bureau",
      "Set CASHARA_REPORT_ROUTES=bureau.",
    ),
    auto(
      "settings.company",
      "The company behind Cashara is named",
      !/^\[.*\]$/.test(input.companyName.trim()),
      "Set the company name in src/content/legal.ts.",
    ),
    auto(
      "settings.wording",
      "Approved wording in use (no drafts)",
      drafts.length === 0,
      `Still draft: ${drafts.map(([k]) => k).join(", ")}.`,
    ),
    auto(
      "settings.retention",
      "Retention periods set",
      unsetRetention.length === 0,
      `Not set: ${unsetRetention.map(([k]) => k).join(", ")}.`,
    ),
    auto(
      "settings.team",
      "At least two team members can enter and publish reports",
      input.editors >= 2,
      `${input.editors} now. A second person must check each shared report and other changes.`,
    ),
  ];
  for (const item of CONFIRMATIONS) {
    checks.push({ ...item, ok: input.confirmed.has(item.key), manual: true });
  }
  return checks;
}

/** Open to real people only when every check passes. Test builds are always open. */
export function isOpenForPeople(config: AppConfig, checks: LaunchCheck[]): boolean {
  return config.environment === "test" || checks.every((c) => c.ok);
}
