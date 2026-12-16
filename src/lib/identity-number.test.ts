import { describe, expect, it } from "vitest";
import { cleanIdentityNumber, identityNumberInfo, lastFour } from "./identity-number";

describe("identity number helpers", () => {
  it("names each type in plain words", () => {
    expect(identityNumberInfo("bvn").label).toBe("Bank Verification Number (BVN)");
    expect(identityNumberInfo("nin").label).toBe("National Identification Number (NIN)");
  });
  it("accepts 11 digits with spaces or dashes", () => {
    expect(cleanIdentityNumber("bvn", "221 2345 6789")).toEqual({
      ok: true,
      digits: "22123456789",
    });
    expect(cleanIdentityNumber("nin", "123-4567-8901")).toEqual({
      ok: true,
      digits: "12345678901",
    });
  });
  it("explains what's wrong in plain words", () => {
    expect(cleanIdentityNumber("bvn", "12345")).toEqual({
      ok: false,
      message: "Your BVN has 11 digits. You typed 5.",
    });
    expect(cleanIdentityNumber("nin", "1234abc8901")).toEqual({
      ok: false,
      message: "Your NIN should only have numbers in it.",
    });
  });
  it("keeps only the last 4 digits", () => {
    expect(lastFour("22123456789")).toBe("6789");
  });
});
