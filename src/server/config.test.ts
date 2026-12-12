import { describe, expect, it } from "vitest";
import { ConfigError, FEATURES, readConfig, SERVICES } from "./config";

describe("readConfig", () => {
  it("defaults every service to the mock and every feature to on", () => {
    const config = readConfig({});
    for (const service of SERVICES) expect(config.providers[service]).toBe("mock");
    for (const feature of FEATURES) expect(config.features[feature]).toBe(true);
  });
  it("refuses a provider that doesn't exist yet", () => {
    expect(() => readConfig({ CASHARA_BUREAU_PROVIDER: "crc" })).toThrow(ConfigError);
  });
  it("reads feature switches", () => {
    const config = readConfig({ CASHARA_FEATURE_OFFERS: "off", CASHARA_FEATURE_PAYMENTS: " ON " });
    expect(config.features.offers).toBe(false);
    expect(config.features.payments).toBe(true);
  });
  it("refuses an unclear switch value", () => {
    expect(() => readConfig({ CASHARA_FEATURE_OFFERS: "yes" })).toThrow(/must be "on" or "off"/);
  });
});
