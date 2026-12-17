import { describe, expect, it } from "vitest";
import { readConfig } from "@/server/config";
import { createAdapters } from "./index";
import { MockIdentityAdapter } from "./identity/mock";
import { MockOffersAdapter } from "./offers/mock";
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

describe("offers adapter", () => {
  const consent = {
    id: "c1",
    type: "partner_referral" as const,
    wordingVersion: "handoff-v1-draft",
    grantedAt: "2026-12-01T00:00:00Z",
    withdrawnAt: null,
    partnerId: "p1",
  };
  it("sends the person to the partner with only the reference", async () => {
    const url = await new MockOffersAdapter().handoffUrl({
      consent,
      partnerId: "p1",
      reference: "CSH-ABCDE12345",
      applyUrlTemplate: "https://partner.example/apply?src=cashara&ref={ref}",
    });
    expect(url).toBe("https://partner.example/apply?src=cashara&ref=CSH-ABCDE12345");
  });
  it("refuses a consent that names another partner, or none", async () => {
    const offers = new MockOffersAdapter();
    const req = {
      partnerId: "p2",
      reference: "CSH-ABCDE12345",
      applyUrlTemplate: "https://x.example/{ref}",
    };
    await expect(offers.handoffUrl({ ...req, consent })).rejects.toThrow(/partner/);
    await expect(
      offers.handoffUrl({ ...req, partnerId: "p1", consent: { ...consent, type: "marketing" } }),
    ).rejects.toThrow();
  });
});

describe("lender check mock", () => {
  const consent = {
    id: "c",
    type: "preapproval_check" as const,
    wordingVersion: "v",
    grantedAt: "2026-12-01T00:00:00Z",
    withdrawnAt: null,
    partnerId: "p1",
  };
  const req = {
    consent,
    partnerId: "p1",
    productId: "x",
    applicant: { fullName: "Example Person", phoneE164: "+2348031234561" },
    summary: { score: 650, onTimeMonths: 8, late12m: 0 },
    amount: 100000,
    termMonths: 6,
  };
  it("answers likely, unlikely or couldn't check", async () => {
    const { MockPreapprovalAdapter } = await import("./preapproval/mock");
    const mock = new MockPreapprovalAdapter(() => new Date("2026-12-12T00:00:00Z"));
    expect((await mock.check(req)).outcome).toBe("likely");
    expect((await mock.check({ ...req, summary: { ...req.summary, late12m: 1 } })).outcome).toBe(
      "unlikely",
    );
    expect(
      (await mock.check({ ...req, applicant: { ...req.applicant, phoneE164: "+2348031234567" } }))
        .outcome,
    ).toBe("not_available");
  });
  it("refuses without a consent naming that lender", async () => {
    const { MockPreapprovalAdapter } = await import("./preapproval/mock");
    const mock = new MockPreapprovalAdapter(() => new Date("2026-12-12T00:00:00Z"));
    await expect(mock.check({ ...req, partnerId: "p2" })).rejects.toThrow();
    await expect(
      mock.check({ ...req, consent: { ...consent, type: "partner_referral" as never } }),
    ).rejects.toThrow();
  });
});
