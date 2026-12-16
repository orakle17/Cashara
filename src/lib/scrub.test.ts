import { describe, expect, it } from "vitest";
import { scrub, scrubText } from "./scrub";

describe("scrubText", () => {
  it("removes phone numbers in any format", () => {
    expect(scrubText("call 08031234567 now")).toBe("call [phone] now");
    expect(scrubText("+234 803 123 4567")).toBe("[phone]");
    expect(scrubText("2348031234567")).toBe("[phone]");
  });
  it("removes BVNs and long numbers", () => {
    expect(scrubText("BVN 22123456789 failed")).toBe("BVN [number] failed");
  });
  it("removes email addresses", () => {
    expect(scrubText("from amaka@example.com")).toBe("from [email]");
  });
  it("leaves ordinary text and amounts alone", () => {
    expect(scrubText("Score 612, owed ₦42,000 since 2026")).toBe(
      "Score 612, owed ₦42,000 since 2026",
    );
  });
});

describe("scrub", () => {
  it("drops sensitive fields and cleans the rest, however deep", () => {
    const event = {
      message: "Lookup failed for 22123456789",
      user: { id: "u1", ip_address: "1.2.3.4" },
      request: { url: "/home", headers: { cookie: "x" }, cookies: "y" },
      extra: {
        nested: {
          bvn: "22123456789",
          nin: "12345678901",
          idNumber: "x",
          note: "phone 08031234567",
        },
      },
      breadcrumbs: [{ message: "ok", data: { fullName: "Amaka Example" } }],
    };
    expect(scrub(event)).toEqual({
      message: "Lookup failed for [number]",
      user: "[removed]",
      request: { url: "/home", headers: "[removed]", cookies: "[removed]" },
      extra: {
        nested: {
          bvn: "[removed]",
          nin: "[removed]",
          idNumber: "[removed]",
          note: "phone [phone]",
        },
      },
      breadcrumbs: [{ message: "ok", data: "[removed]" }],
    });
  });
});
