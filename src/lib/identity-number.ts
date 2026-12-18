import { say } from "@/i18n";
import { en, type Messages } from "@/i18n/en";

/**
 * The identity number Cashara asks for: BVN or NIN. Which one is a setting
 * (CASHARA_IDENTITY_NUMBER) because it must be confirmed before launch
 * (docs/SPEC.md → Must be confirmed before launch). Screens, wording and checks
 * use these helpers instead of naming BVN directly.
 */

export const IDENTITY_NUMBER_TYPES = ["bvn", "nin"] as const;
export type IdentityNumberType = (typeof IDENTITY_NUMBER_TYPES)[number];

export interface IdentityNumberInfo {
  type: IdentityNumberType;
  /** Short name used in sentences: "BVN". */
  short: string;
  /** Full name for labels: "Bank Verification Number (BVN)". */
  label: string;
  /** How to find it if you don't know it. */
  howToFind: string;
  length: number;
}

export const IDENTITY_NUMBERS: Record<IdentityNumberType, IdentityNumberInfo> = {
  bvn: {
    type: "bvn",
    short: "BVN",
    label: "Bank Verification Number (BVN)",
    howToFind: "Don’t know it? Dial *565*0# from the phone linked to your bank.",
    length: 11,
  },
  nin: {
    type: "nin",
    short: "NIN",
    label: "National Identification Number (NIN)",
    howToFind: "Don’t know it? Dial *346# from the phone linked to your NIN.",
    length: 11,
  },
};

export function identityNumberInfo(type: IdentityNumberType): IdentityNumberInfo {
  return IDENTITY_NUMBERS[type];
}

/** Strips spaces and dashes and checks the length. Returns the digits, or null with a plain reason. */
export function cleanIdentityNumber(
  type: IdentityNumberType,
  input: string,
  m: Messages["identity"]["errors"] = en.identity.errors,
): { ok: true; digits: string } | { ok: false; message: string } {
  const info = IDENTITY_NUMBERS[type];
  const digits = input.replace(/[\s-]/g, "");
  if (!/^\d+$/.test(digits)) {
    return { ok: false, message: say(m.digitsOnly, { id: info.short }) };
  }
  if (digits.length !== info.length) {
    return {
      ok: false,
      message: say(m.wrongLength, { id: info.short, length: info.length, typed: digits.length }),
    };
  }
  return { ok: true, digits };
}

/** Last 4 digits, the only part ever stored or shown: "ending 6789". */
export function lastFour(digits: string): string {
  return digits.slice(-4);
}
