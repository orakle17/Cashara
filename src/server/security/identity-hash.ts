import { createHmac } from "node:crypto";
import type { IdentityNumberType } from "@/lib/identity-number";

/**
 * Keyed fingerprint of a BVN or NIN (HMAC-SHA256 with a secret pepper kept outside the
 * database). Lets us spot one number used on two accounts without ever storing the number.
 * Without the pepper, nobody can work the number back out from the hash.
 */
export function hashIdentityNumber(
  type: IdentityNumberType,
  digits: string,
  pepper: string,
): string {
  if (!/^\d{11}$/.test(digits)) throw new RangeError("Identity number must be 11 digits");
  if (pepper.length < 32)
    throw new RangeError("Identity hash pepper must be at least 32 characters");
  return createHmac("sha256", pepper).update(`${type}:${digits}`).digest("hex");
}
