import {
  cleanIdentityNumber,
  identityNumberInfo,
  type IdentityNumberType,
} from "./identity-number";

export interface IdentityFormValues {
  fullName: string;
  idNumber: string;
  consent: boolean;
}

export type IdentityFormErrors = Partial<Record<keyof IdentityFormValues, string>>;

/** Checks the identity and consent form, with plain messages that say what to fix. */
export function validateIdentityForm(
  values: IdentityFormValues,
  idType: IdentityNumberType,
): { ok: true; fullName: string; digits: string } | { ok: false; errors: IdentityFormErrors } {
  const errors: IdentityFormErrors = {};
  const fullName = values.fullName.trim().replace(/\s+/g, " ");
  if (fullName.length < 3 || !fullName.includes(" ")) {
    errors.fullName = "Enter your first and last name, as your bank has them.";
  } else if (fullName.length > 100 || !/^[\p{L}][\p{L} .'-]*$/u.test(fullName)) {
    errors.fullName = "Use letters only, as your name appears at your bank.";
  }
  const id = cleanIdentityNumber(idType, values.idNumber);
  if (!values.idNumber.trim()) errors.idNumber = `Enter your ${identityNumberInfo(idType).short}.`;
  else if (!id.ok) errors.idNumber = id.message;
  if (!values.consent) {
    errors.consent =
      "Tick the box to let us ask CRC for your report. We can't show your credit health without it.";
  }
  if (Object.keys(errors).length || !id.ok) return { ok: false, errors };
  return { ok: true, fullName, digits: id.digits };
}

export function identityResultMessage(
  status: "not_found" | "details_mismatch",
  idType: IdentityNumberType,
): string {
  const short = identityNumberInfo(idType).short;
  return status === "not_found"
    ? `We couldn't find that ${short}. Check the 11 digits and try again.`
    : `The name doesn't match the one on your ${short}. Use your name exactly as it's written there.`;
}
