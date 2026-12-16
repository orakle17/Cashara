import { describe, expect, it } from "vitest";
import { signInText } from "./sms-text";

describe("signInText", () => {
  it("is short, plain and warns against sharing", () => {
    const text = signInText("482913");
    expect(text).toContain("482913");
    expect(text).toMatch(/Never share it/);
    expect(text.length).toBeLessThanOrEqual(160);
  });
  it("refuses anything that isn't a code", () => {
    expect(() => signInText("abc")).toThrow(RangeError);
  });
});
