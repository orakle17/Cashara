import { describe, expect, it } from "vitest";
import { ConfigError, readConfig, SERVICES } from "./config";

describe("readConfig", () => {
  it("defaults every service to the mock", () => {
    const config = readConfig({});
    for (const service of SERVICES) expect(config.providers[service]).toBe("mock");
  });
  it("refuses a provider that doesn't exist yet", () => {
    expect(() => readConfig({ CASHARA_BUREAU_PROVIDER: "crc" })).toThrow(ConfigError);
  });
  it("asks for a BVN unless set to NIN", () => {
    expect(readConfig({}).identityNumber).toBe("bvn");
    expect(readConfig({ CASHARA_IDENTITY_NUMBER: "NIN" }).identityNumber).toBe("nin");
    expect(() => readConfig({ CASHARA_IDENTITY_NUMBER: "passport" })).toThrow(/bvn or nin/);
  });
  it("offers both ways to get a report during the pilot, unless set", () => {
    expect(readConfig({}).reportRoutes).toEqual(["bureau", "upload"]);
    expect(readConfig({ CASHARA_REPORT_ROUTES: "bureau" }).reportRoutes).toEqual(["bureau"]);
    expect(readConfig({ CASHARA_REPORT_ROUTES: " Upload , upload" }).reportRoutes).toEqual([
      "upload",
    ]);
    expect(() => readConfig({ CASHARA_REPORT_ROUTES: "whatsapp" })).toThrow(
      /CASHARA_REPORT_ROUTES/,
    );
    expect(() => readConfig({ CASHARA_REPORT_ROUTES: " , " })).toThrow(/CASHARA_REPORT_ROUTES/);
  });
  it("is a test build unless set to live", () => {
    expect(readConfig({}).environment).toBe("test");
    expect(readConfig({ CASHARA_ENVIRONMENT: "Live" }).environment).toBe("live");
    expect(() => readConfig({ CASHARA_ENVIRONMENT: "prod" })).toThrow(/CASHARA_ENVIRONMENT/);
  });
});
