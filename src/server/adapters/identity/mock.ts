import { cleanIdentityNumber, lastFour } from "@/lib/identity-number";
import type { IdentityAdapter, IdentityCheckRequest, IdentityCheckResult } from "./types";

/**
 * Identity mock for BVN and NIN. Rules (EXAMPLE ONLY):
 * - a number starting with 0 is "not found"
 * - a number starting with 9 has a name that doesn't match
 * - anything else is verified
 */
export class MockIdentityAdapter implements IdentityAdapter {
  readonly provider = "mock";
  readonly supports = ["bvn", "nin"] as const;

  constructor(private readonly now: () => Date = () => new Date()) {}

  async verify({ idType, idNumber }: IdentityCheckRequest): Promise<IdentityCheckResult> {
    const cleaned = cleanIdentityNumber(idType, idNumber);
    if (!cleaned.ok) throw new RangeError(cleaned.message);
    const digits = cleaned.digits;
    const base = { idType, idLast4: lastFour(digits), checkedAt: this.now().toISOString() };
    if (digits.startsWith("0"))
      return { ...base, status: "not_found", nameMatch: false, phoneMatch: false };
    if (digits.startsWith("9"))
      return { ...base, status: "details_mismatch", nameMatch: false, phoneMatch: true };
    return { ...base, status: "verified", nameMatch: true, phoneMatch: true };
  }
}
