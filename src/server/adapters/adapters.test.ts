import { describe, expect, it } from "vitest";
import { readConfig } from "@/server/config";
import { createAdapters } from "./index";
import { MockIdentityAdapter } from "./identity/mock";
import { MockOffersAdapter } from "./offers/mock";
import { totalCost } from "./offers/types";
import { MockSmsAdapter } from "./sms/mock";

describe("createAdapters", () => {
  it("gives a mock for every service by default", () => {
    const adapters = createAdapters(readConfig({}));
    for (const adapter of Object.values(adapters)) expect(adapter.provider).toBe("mock");
  });
});

describe("SMS mock", () => {
  it("doesn't send, but hands the message to its sink with a +234 number", async () => {
    const received: unknown[] = [];
    const sms = new MockSmsAdapter(async (m) => {
      received.push(m);
    });
    await sms.send({ to: "2348031234567", body: "Your Cashara code is 123456." });
    expect(received).toEqual([{ to: "+2348031234567", body: "Your Cashara code is 123456." }]);
  });
  it("refuses a number that isn't Nigerian", async () => {
    await expect(new MockSmsAdapter().send({ to: "+447700900123", body: "x" })).rejects.toThrow(
      RangeError,
    );
  });
});

describe("identity mock", () => {
  const identity = new MockIdentityAdapter();
  const person = { fullName: "Example Person", phoneE164: "+2348031234567" };

  it.each(["bvn", "nin"] as const)(
    "checks a %s and never returns the full number",
    async (idType) => {
      const result = await identity.verify({ ...person, idType, idNumber: "22123456789" });
      expect(result).toMatchObject({ idType, status: "verified", idLast4: "6789" });
      expect(JSON.stringify(result)).not.toContain("22123456789");
    },
  );
  it("covers not found and mismatched names", async () => {
    expect(
      (await identity.verify({ ...person, idType: "bvn", idNumber: "01234567890" })).status,
    ).toBe("not_found");
    expect(
      (await identity.verify({ ...person, idType: "nin", idNumber: "91234567890" })).status,
    ).toBe("details_mismatch");
  });
  it("refuses something that isn't 11 digits, naming the right number", async () => {
    await expect(identity.verify({ ...person, idType: "bvn", idNumber: "1234" })).rejects.toThrow(
      "Your BVN has 11 digits. You typed 4.",
    );
    await expect(identity.verify({ ...person, idType: "nin", idNumber: "1234" })).rejects.toThrow(
      "Your NIN has 11 digits. You typed 4.",
    );
  });
});

describe("total cost", () => {
  it("is deposit plus every monthly payment", () => {
    expect(totalCost({ deposit: 0, monthly: 142000, termMonths: 12 })).toBe(1704000);
    expect(totalCost({ deposit: 50000, monthly: 38000, termMonths: 6 })).toBe(278000);
  });
  it("refuses impossible numbers", () => {
    expect(() => totalCost({ deposit: -1, monthly: 1000, termMonths: 6 })).toThrow(RangeError);
    expect(() => totalCost({ deposit: 0, monthly: 1000, termMonths: 6.5 })).toThrow(RangeError);
  });
  it("adds up for every example product, and each is labelled as an example", async () => {
    for (const product of await new MockOffersAdapter().listProducts()) {
      expect(product.totalCost).toBe(totalCost(product));
      expect(product.isExample).toBe(true);
      expect(product.partnerName).toMatch(/\(example\)$/);
    }
  });
  it("refuses a referral without consent", async () => {
    await expect(
      new MockOffersAdapter().sendReferral({ productId: "prod-rent-a", consentId: "" }),
    ).rejects.toThrow(/consent/);
  });
});
