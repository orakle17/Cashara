import { describe, expect, it } from "vitest";
import { secondStepIsFresh } from "./staff";

describe("team two-step sign-in", () => {
  const now = Date.parse("2026-12-17T20:00:00Z");
  const at = (hoursAgo: number) => Math.floor((now - hoursAgo * 3600_000) / 1000);
  it("asks for a fresh authenticator code after 12 hours", () => {
    expect(secondStepIsFresh([{ method: "totp", timestamp: at(1) }], now)).toBe(true);
    expect(secondStepIsFresh([{ method: "totp", timestamp: at(13) }], now)).toBe(false);
  });
  it("needs an authenticator code, not just a password", () => {
    expect(secondStepIsFresh([{ method: "password", timestamp: at(0) }], now)).toBe(false);
    expect(secondStepIsFresh(["totp"], now)).toBe(false);
    expect(secondStepIsFresh([], now)).toBe(false);
  });
  it("uses the latest code", () => {
    expect(
      secondStepIsFresh(
        [
          { method: "totp", timestamp: at(20) },
          { method: "totp", timestamp: at(2) },
        ],
        now,
      ),
    ).toBe(true);
  });
});
