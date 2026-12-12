import type { IdentityAdapter, IdentityCheckRequest, IdentityCheckResult } from "./types";

/**
 * Identity mock. Rules (EXAMPLE ONLY):
 * - a BVN starting with 0 is "not found"
 * - a BVN starting with 9 has a name that doesn't match
 * - anything else is verified
 */
export class MockIdentityAdapter implements IdentityAdapter {
  readonly provider = "mock";

  constructor(private readonly now: () => Date = () => new Date()) {}

  async verifyBvn({ bvn }: IdentityCheckRequest): Promise<IdentityCheckResult> {
    if (!/^\d{11}$/.test(bvn)) throw new RangeError("A BVN is 11 digits.");
    const base = { bvnLast4: bvn.slice(-4), checkedAt: this.now().toISOString() };
    if (bvn.startsWith("0"))
      return { ...base, status: "not_found", nameMatch: false, phoneMatch: false };
    if (bvn.startsWith("9"))
      return { ...base, status: "details_mismatch", nameMatch: false, phoneMatch: true };
    return { ...base, status: "verified", nameMatch: true, phoneMatch: true };
  }
}
