import { describe, expect, it } from "vitest";
import { readConfig } from "@/server/config";
import { CONFIRMATIONS, isOpenForPeople, launchChecks, type LaunchInput } from "./checks";

function input(overrides: Partial<LaunchInput> = {}): LaunchInput {
  return {
    config: readConfig({}),
    features: {
      offers: true,
      credit_builder: true,
      preapproval: false,
      payments: false,
      pidgin: true,
    },
    companyName: "Cardozer Global Ltd",
    wordingVersions: { report_pull: "report-pull-v1-draft", privacy: "privacy-v2-draft" },
    retention: { "retention.credit_reports_months": null },
    editors: 1,
    confirmed: new Set(),
    ...overrides,
  };
}

function failing(i: LaunchInput) {
  return launchChecks(i)
    .filter((c) => !c.ok)
    .map((c) => c.key);
}

describe("launch checks", () => {
  it("lists everything still to do on today's test build", () => {
    const keys = failing(input());
    expect(keys).toEqual(
      expect.arrayContaining([
        "settings.environment",
        "settings.real_services",
        "settings.partner_features",
        "settings.report_routes",
        "settings.wording",
        "settings.retention",
        "settings.team",
        ...CONFIRMATIONS.map((c) => c.key),
      ]),
    );
    expect(keys).not.toContain("settings.company");
  });

  it("says what to fix", () => {
    const wording = launchChecks(input()).find((c) => c.key === "settings.wording");
    expect(wording?.detail).toBe("Still draft: report_pull, privacy.");
    const services = launchChecks(input()).find((c) => c.key === "settings.real_services");
    expect(services?.detail).toBe("Still on the mock: sms, identity, bureau.");
  });

  it("flags the [Company name] placeholder", () => {
    expect(failing(input({ companyName: "[Company name]" }))).toContain("settings.company");
  });

  it("passes partner features that are switched off", () => {
    const off = {
      offers: false,
      credit_builder: false,
      preapproval: false,
      payments: false,
      pidgin: true,
    };
    expect(failing(input({ features: off }))).not.toContain("settings.partner_features");
    const on = launchChecks(input()).find((c) => c.key === "settings.partner_features");
    expect(on?.detail).toBe(
      "Switch these off in Team admin → Switches until their partner signs: credit_builder, offers.",
    );
  });

  it("stays closed in live until every check passes, and test builds stay open", () => {
    const live = readConfig({ CASHARA_ENVIRONMENT: "live" });
    expect(isOpenForPeople(live, launchChecks(input({ config: live })))).toBe(false);
    expect(isOpenForPeople(readConfig({}), launchChecks(input()))).toBe(true);
    const allGood = launchChecks(input({ config: live })).map((c) => ({ ...c, ok: true }));
    expect(isOpenForPeople(live, allGood)).toBe(true);
  });

  it("covers every 'Must be confirmed before launch' topic", () => {
    const labels = CONFIRMATIONS.map((c) => c.label).join(" ");
    for (const topic of ["BVN", "iGree", "Nigeria", "CRC", "kept", "backups"]) {
      expect(labels).toContain(topic);
    }
  });
});
