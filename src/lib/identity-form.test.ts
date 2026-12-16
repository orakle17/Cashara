import { describe, expect, it } from "vitest";
import { identityResultMessage, validateIdentityForm } from "./identity-form";

const good = { fullName: "  Amaka   Obi ", idNumber: "221 2345 6789", consent: true };

describe("validateIdentityForm", () => {
  it("accepts a full name, 11 digits and consent, tidying spaces", () => {
    expect(validateIdentityForm(good, "bvn")).toEqual({
      ok: true,
      fullName: "Amaka Obi",
      digits: "22123456789",
    });
  });
  it("needs consent, with a plain reason", () => {
    const result = validateIdentityForm({ ...good, consent: false }, "bvn");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.consent).toMatch(/Tick the box/);
  });
  it("needs a first and last name in letters", () => {
    const one = validateIdentityForm({ ...good, fullName: "Amaka" }, "bvn");
    const digits = validateIdentityForm({ ...good, fullName: "Amaka 0bi7" }, "bvn");
    expect(!one.ok && one.errors.fullName).toMatch(/first and last name/);
    expect(!digits.ok && digits.errors.fullName).toMatch(/letters only/);
  });
  it("accepts names with apostrophes, hyphens and accents", () => {
    expect(validateIdentityForm({ ...good, fullName: "Ọlá Adé-Bámidélé O'Neil" }, "nin").ok).toBe(
      true,
    );
  });
  it("names the right identity number in errors", () => {
    const empty = validateIdentityForm({ ...good, idNumber: "" }, "nin");
    const short = validateIdentityForm({ ...good, idNumber: "1234" }, "bvn");
    expect(!empty.ok && empty.errors.idNumber).toBe("Enter your NIN.");
    expect(!short.ok && short.errors.idNumber).toBe("Your BVN has 11 digits. You typed 4.");
  });
});

describe("identityResultMessage", () => {
  it("explains what to do next", () => {
    expect(identityResultMessage("not_found", "bvn")).toBe(
      "We couldn't find that BVN. Check the 11 digits and try again.",
    );
    expect(identityResultMessage("details_mismatch", "nin")).toMatch(/exactly as it's written/);
  });
});
