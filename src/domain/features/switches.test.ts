import { describe, expect, it } from "vitest";
import { readConfig } from "@/server/config";
import { cantSwitchOn, FEATURE_INFO, readReason } from "./switches";

describe("feature switches", () => {
  it("lets the team switch built features on a test build, even on the mock", () => {
    const test = readConfig({});
    expect(cantSwitchOn("offers", test)).toBeNull();
    expect(cantSwitchOn("credit_builder", test)).toBeNull();
    expect(cantSwitchOn("preapproval", test)).toBeNull();
  });
  it("never lets a mock feature go on in the live app", () => {
    const live = readConfig({ CASHARA_ENVIRONMENT: "live" });
    expect(cantSwitchOn("offers", live)).toMatch(/Connect a real partner first/);
    expect(cantSwitchOn("preapproval", live)).toMatch(/real partner/);
  });
  it("lets Pidgin go live only once a fluent reader has signed it off", () => {
    const live = readConfig({ CASHARA_ENVIRONMENT: "live" });
    expect(cantSwitchOn("pidgin", readConfig({}))).toBeNull();
    expect(cantSwitchOn("pidgin", live)).toMatch(/fluent reader/);
    expect(cantSwitchOn("pidgin", live, new Set(["founders.pidgin"]))).toBeNull();
  });
  it("keeps premium off until it's built", () => {
    expect(FEATURE_INFO.payments.built).toBe(false);
    expect(cantSwitchOn("payments", readConfig({}))).toBe("This isn't built yet.");
  });
  it("needs a short reason for every change", () => {
    expect(readReason("  ").ok).toBe(false);
    expect(readReason("ok").ok).toBe(false);
    expect(readReason("x".repeat(201)).ok).toBe(false);
    expect(readReason("  Partner   signed 3 Feb ")).toEqual({
      ok: true,
      reason: "Partner signed 3 Feb",
    });
  });
  it("says in plain words what people see when each feature is off", () => {
    for (const info of Object.values(FEATURE_INFO)) {
      expect(info.whenOff.length).toBeGreaterThan(10);
      expect(info.label).not.toMatch(/_/);
    }
  });
});
