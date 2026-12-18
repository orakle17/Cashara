import {
  cleanIdentityNumber,
  identityNumberInfo,
  type IdentityNumberType,
} from "./identity-number";
import { say } from "@/i18n";
import { en, type Messages } from "@/i18n/en";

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
  m: Messages["identity"]["errors"] = en.identity.errors,
): { ok: true; fullName: string; digits: string } | { ok: false; errors: IdentityFormErrors } {
  const errors: IdentityFormErrors = {};
  const fullName = values.fullName.trim().replace(/\s+/g, " ");
  if (fullName.length < 3 || !fullName.includes(" ")) {
    errors.fullName = m.name;
  } else if (fullName.length > 100 || !/^[\p{L}][\p{L} .'-]*$/u.test(fullName)) {
    errors.fullName = m.nameLetters;
  }
  const id = cleanIdentityNumber(idType, values.idNumber, m);
  if (!values.idNumber.trim())
    errors.idNumber = say(m.enterNumber, { id: identityNumberInfo(idType).short });
  else if (!id.ok) errors.idNumber = id.message;
  if (!values.consent) {
    errors.consent = m.consent;
  }
  if (Object.keys(errors).length || !id.ok) return { ok: false, errors };
  return { ok: true, fullName, digits: id.digits };
}

export function identityResultMessage(
  status: "not_found" | "details_mismatch",
  idType: IdentityNumberType,
  m: Messages["identity"]["errors"] = en.identity.errors,
): string {
  const short = identityNumberInfo(idType).short;
  return say(status === "not_found" ? m.notFound : m.mismatch, { id: short });
}
