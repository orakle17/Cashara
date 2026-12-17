/**
 * Consent wording and privacy notice. DRAFTS: the lawyer must approve the wording and the
 * founders must name the company before real users sign up (docs/SPEC.md → Open decisions).
 *
 * Every version is kept forever: a consent row stores its version AND the exact text shown,
 * so changing wording means adding a new version here, never editing an old one.
 */
import { identityNumberInfo, type IdentityNumberType } from "@/lib/identity-number";

/** The company behind Cashara, as registered with the Corporate Affairs Commission. */
export const COMPANY_NAME = "Cardozer Global Ltd";
export const COMPANY_RC_NUMBER = "1882957";

/** Shown in v0 wording, before the company was named. Kept so old consents read as agreed. */
const PLACEHOLDER_COMPANY = "[Company name]";

export const DRAFT_LABEL = "Draft wording: waiting for legal review";

type ReportPullWording = (ctx: { idType: IdentityNumberType }) => string;

export const REPORT_PULL_CONSENTS: Record<string, ReportPullWording> = {
  "report-pull-v0-draft": ({ idType }) =>
    `I agree that ${PLACEHOLDER_COMPANY}, which runs Cashara, may use my ${identityNumberInfo(idType).short} to ask CRC Credit Bureau for my credit report, to show me my credit health and tips. Cashara may ask CRC for an updated report from time to time, up to once a month, while I use the app. I can withdraw this at any time in Settings, and Cashara will stop asking for my report.`,
  "report-pull-v1-draft": ({ idType }) =>
    `I agree that ${COMPANY_NAME}, which runs Cashara, may use my ${identityNumberInfo(idType).short} to ask CRC Credit Bureau for my credit report, to show me my credit health and tips. Cashara may ask CRC for an updated report from time to time, up to once a month, while I use the app. I can withdraw this at any time in Settings, and Cashara will stop asking for my report.`,
};

export const CURRENT_REPORT_PULL_CONSENT = "report-pull-v1-draft";

/** The exact consent text shown on screen and stored with the consent. */
export function reportPullConsentText(
  idType: IdentityNumberType,
  version = CURRENT_REPORT_PULL_CONSENT,
): string {
  const wording = REPORT_PULL_CONSENTS[version];
  if (!wording) throw new Error(`Unknown consent version ${version}`);
  return wording({ idType });
}

type DisputeWording = (ctx: { idType: IdentityNumberType }) => string;

/** Shown above the "Send" button on the dispute form; tapping it records this consent. */
export const DISPUTE_CONSENTS: Record<string, DisputeWording> = {
  "dispute-v0-draft": ({ idType }) =>
    `I ask ${PLACEHOLDER_COMPANY}, which runs Cashara, to send this dispute to CRC Credit Bureau for me. Cashara will share the record, the reason I picked, my note, my name and the last 4 digits of my ${identityNumberInfo(idType).short} with CRC, so CRC can check the record with the lender. I can withdraw the dispute until it is sent.`,
  "dispute-v1-draft": ({ idType }) =>
    `I ask ${COMPANY_NAME}, which runs Cashara, to send this dispute to CRC Credit Bureau for me. Cashara will share the record, the reason I picked, my note, my name and the last 4 digits of my ${identityNumberInfo(idType).short} with CRC, so CRC can check the record with the lender. I can withdraw the dispute until it is sent.`,
};

export const CURRENT_DISPUTE_CONSENT = "dispute-v1-draft";

/** For people in the pilot, who shared their own CRC report instead of an identity number. */
export const SHARED_REPORT_DISPUTE_CONSENT = "dispute-shared-v1-draft";
DISPUTE_CONSENTS["dispute-shared-v0-draft"] = () =>
  `I ask ${PLACEHOLDER_COMPANY}, which runs Cashara, to send this dispute to CRC Credit Bureau for me. Cashara will share the record, the reason I picked, my note, my name and the date of the CRC report I shared with CRC, so CRC can check the record with the lender. I can withdraw the dispute until it is sent.`;
DISPUTE_CONSENTS[SHARED_REPORT_DISPUTE_CONSENT] = () =>
  `I ask ${COMPANY_NAME}, which runs Cashara, to send this dispute to CRC Credit Bureau for me. Cashara will share the record, the reason I picked, my note, my name and the date of the CRC report I shared with CRC, so CRC can check the record with the lender. I can withdraw the dispute until it is sent.`;

/** Which dispute wording applies: by identity number, or by the report they shared. */
export function disputeConsentVersion(hasIdentityNumber: boolean): string {
  return hasIdentityNumber ? CURRENT_DISPUTE_CONSENT : SHARED_REPORT_DISPUTE_CONSENT;
}

export function disputeConsentText(
  idType: IdentityNumberType,
  version = CURRENT_DISPUTE_CONSENT,
): string {
  const wording = DISPUTE_CONSENTS[version];
  if (!wording) throw new Error(`Unknown consent version ${version}`);
  return wording({ idType });
}

/** Shown before someone uploads the self-enquiry report they got from CRC (the pilot). */
export const PILOT_SHARE_CONSENTS: Record<string, string> = {
  "pilot-share-v0-draft": `I share with ${PLACEHOLDER_COMPANY}, which runs Cashara, the credit report I got from CRC Credit Bureau. Cashara may read it, type its details into the app, and keep a locked copy, to show me my credit health and tips. Cashara's team will see the report. I can withdraw this at any time in Settings: Cashara will then delete the copy and won't use it any more.`,
  "pilot-share-v1-draft": `I share with ${COMPANY_NAME}, which runs Cashara, the credit report I got from CRC Credit Bureau. Cashara may read it, type its details into the app, and keep a locked copy, to show me my credit health and tips. Cashara's team will see the report. I can withdraw this at any time in Settings: Cashara will then delete the copy and won't use it any more.`,
};

export const CURRENT_PILOT_SHARE_CONSENT = "pilot-share-v1-draft";

export function pilotShareConsentText(version = CURRENT_PILOT_SHARE_CONSENT): string {
  const wording = PILOT_SHARE_CONSENTS[version];
  if (!wording) throw new Error(`Unknown consent version ${version}`);
  return wording;
}

/**
 * Shown on "You're leaving Cashara", before going to a partner's site to apply. Tapping
 * Continue records it, naming the partner (consent type partner_referral).
 */
type HandoffWording = (ctx: { partner: string; product: string }) => string;
export const HANDOFF_CONSENTS: Record<string, HandoffWording> = {
  "handoff-v1-draft": ({ partner, product }) =>
    `I'm going to ${partner}'s website to apply for their ${product}. I agree that ${COMPANY_NAME}, which runs Cashara, may give ${partner} a reference number linked to me, so ${partner} can tell Cashara what happens to my application. Cashara doesn't send ${partner} my name, phone number or credit report. Cashara may be paid if I take this offer. I can withdraw this in Settings.`,
};

export const CURRENT_HANDOFF_CONSENT = "handoff-v1-draft";

export function handoffConsentText(
  ctx: { partner: string; product: string },
  version = CURRENT_HANDOFF_CONSENT,
): string {
  const wording = HANDOFF_CONSENTS[version];
  if (!wording) throw new Error(`Unknown consent version ${version}`);
  return wording(ctx);
}

/** Shown before a lender's own check (pre-approval), naming the lender and listing what's sent. */
type PreapprovalWording = (ctx: { partner: string; sends: string[] }) => string;
export const PREAPPROVAL_CONSENTS: Record<string, PreapprovalWording> = {
  "preapproval-v1-draft": ({ partner, sends }) =>
    `I agree that ${COMPANY_NAME}, which runs Cashara, may send ${partner} the following, so ${partner} can check whether they're likely to accept me: ${sends.map((x) => x.replace(/\.$/, "")).join("; ")}. ${partner} will tell Cashara the answer. This isn't an application, and ${partner} makes the final decision if I apply. I can withdraw this in Settings.`,
};

export const CURRENT_PREAPPROVAL_CONSENT = "preapproval-v1-draft";

export function preapprovalConsentText(
  ctx: { partner: string; sends: string[] },
  version = CURRENT_PREAPPROVAL_CONSENT,
): string {
  const wording = PREAPPROVAL_CONSENTS[version];
  if (!wording) throw new Error(`Unknown consent version ${version}`);
  return wording(ctx);
}

/** Shown wherever offers are, at the top and bottom of results. */
export const BROKER_LINE =
  "Cashara isn't a lender. We may be paid by partners if you take an offer. The lender makes the final decision.";

export const PRIVACY_NOTICE_VERSION = "privacy-v3-draft";

export interface NoticeSection {
  heading: string;
  body: string[];
}

export function privacyNotice(idType: IdentityNumberType): NoticeSection[] {
  const id = identityNumberInfo(idType).short;
  return [
    {
      heading: "Who we are",
      body: [
        `Cashara is run by ${COMPANY_NAME} (RC ${COMPANY_RC_NUMBER}), a company registered in Nigeria. Cashara helps you understand your credit report. We don't lend money, and we never sell your data.`,
      ],
    },
    {
      heading: "What we collect, and why",
      body: [
        "Your phone number, so you can sign in with a code we text you.",
        `Your full name and ${id}, so we can check it's really you and find your report at the credit bureau. We keep only a coded fingerprint and the last 4 digits of your ${id}, never the full number.`,
        "Your credit report from CRC Credit Bureau, only after you agree, so we can explain it and give you tips. If you upload a report you got from CRC yourself, we keep a locked copy of the file.",
        "Which consents you gave, with the exact wording and time, so we can prove what you agreed to.",
      ],
    },
    {
      heading: "Who we share it with",
      body: [
        `CRC Credit Bureau, to get your report. We send your name and ${id} only after you agree.`,
        `CRC Credit Bureau again if you raise a dispute: the record, your reason and note, your name and the last 4 digits of your ${id}, only after you tap Send.`,
        "Partners, only if you choose an offer and agree to go to that named partner. We give them only a reference number, so they can tell us what happened to your application. Your name, phone number and report stay with Cashara.",
        "Service providers who help us run Cashara (for example, hosting), under contract and only for that job.",
      ],
    },
    {
      heading: "Where your data is kept",
      body: ["[Where data is stored and the safeguards used: waiting for legal advice.]"],
    },
    {
      heading: "How long we keep it",
      body: ["[How long each type of data is kept: waiting for legal advice.]"],
    },
    {
      heading: "Your rights",
      body: [
        "See and download everything we hold about you: Settings, then Your data.",
        "Withdraw any consent: Settings, then Your consents. We stop from then on. A dispute already sent to CRC can't be taken back.",
        "Delete your account: Settings, then Delete my account. We remove your data and keep only a record of the consents you gave, without your name or phone number, for as long as the law requires.",
        "You can complain to the Nigeria Data Protection Commission.",
        "[How to contact us: to be added.]",
      ],
    },
  ];
}
