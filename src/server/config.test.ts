import { describe, expect, it } from "vitest";
import { ConfigError, FEATURES, readConfig, SERVICES } from "./config";

describe("readConfig", () => {
  it("defaults every service to the mock and every feature but lender checks to on", () => {
    const config = readConfig({});
    for (const service of SERVICES) expect(config.providers[service]).toBe("mock");
    for (const feature of FEATURES) {
      expect(config.features[feature]).toBe(feature !== "preapproval");
    }
  });
  it("keeps lender checks off unless switched on", () => {
    expect(readConfig({ CASHARA_FEATURE_PREAPPROVAL: "on" }).features.preapproval).toBe(true);
    expect(readConfig({ CASHARA_FEATURE_PREAPPROVAL: "off" }).features.preapproval).toBe(false);
  });
  it("refuses a provider that doesn't exist yet", () => {
    expect(() => readConfig({ CASHARA_BUREAU_PROVIDER: "crc" })).toThrow(ConfigError);
  });
  it("reads feature switches", () => {
    const config = readConfig({ CASHARA_FEATURE_OFFERS: "off", CASHARA_FEATURE_PAYMENTS: " ON " });
    expect(config.features.offers).toBe(false);
    expect(config.features.payments).toBe(true);
  });
  it("asks for a BVN unless set to NIN", () => {
    expect(readConfig({}).identityNumber).toBe("bvn");
    expect(readConfig({ CASHARA_IDENTITY_NUMBER: "NIN" }).identityNumber).toBe("nin");
    expect(() => readConfig({ CASHARA_IDENTITY_NUMBER: "passport" })).toThrow(/bvn or nin/);
  });
  it("refuses an unclear switch value", () => {
    expect(() => readConfig({ CASHARA_FEATURE_OFFERS: "yes" })).toThrow(/must be "on" or "off"/);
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
