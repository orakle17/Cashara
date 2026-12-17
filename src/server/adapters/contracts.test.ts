import { describe, it } from "vitest";
import { MockBureauAdapter } from "./bureau/mock";
import { bureauContract, identityContract, smsContract } from "./contracts";
import { MockIdentityAdapter } from "./identity/mock";
import { MockSmsAdapter } from "./sms/mock";

// A real provider adds the same three lines against its sandbox before it can be switched on.
describe("adapter contracts: mocks", () => {
  it("SMS keeps the contract", async () => {
    await smsContract(new MockSmsAdapter(), "+2348031234567");
  });
  it("identity check keeps the contract", async () => {
    const base = {
      idType: "nin" as const,
      fullName: "Example Person",
      phoneE164: "+2348031234567",
    };
    await identityContract(new MockIdentityAdapter(), {
      verified: { ...base, idNumber: "12345678901" },
      notFound: { ...base, idNumber: "02345678901" },
    });
  });
  it("credit bureau keeps the contract", async () => {
    await bureauContract(new MockBureauAdapter(() => new Date("2026-12-12T10:00:00Z")), {
      withFile: { sampleRef: "sample-mixed" },
      noFile: { sampleRef: "sample-no-file" },
    });
  });
});
