import { describe, expect, it } from "vitest";
import { authErrorMessage } from "./auth-errors";

describe("authErrorMessage", () => {
  it.each([
    [{ code: "otp_expired" }, "That code has expired. Ask for a new one below."],
    [
      { code: "invalid_credentials" },
      "That code isn't right. Check the text we sent and try again.",
    ],
    [
      { message: "Token has expired or is invalid" },
      "That code has expired. Ask for a new one below.",
    ],
    [{ status: 429 }, "You've asked for a lot of codes. Wait a few minutes, then try again."],
    [
      { message: "For security purposes, you can only request this after 47 seconds." },
      "We've just sent you a code. Wait a minute before asking for another.",
    ],
    [
      { name: "AuthRetryableFetchError", status: 0, message: "fetch failed" },
      "We couldn't connect. Check your internet connection, then try again.",
    ],
    [
      { code: "phone_provider_disabled", status: 400 },
      "Sign-in by phone isn't switched on yet. Please try again later.",
    ],
    [
      { code: "sms_send_failed" },
      "We couldn't send the text just now. Check your number, then try again in a minute.",
    ],
    [
      { message: "database error 42P01" },
      "Something went wrong on our side. Please try again in a minute.",
    ],
    [null, "Something went wrong on our side. Please try again in a minute."],
  ])("explains %j in plain words", (error, expected) => {
    expect(authErrorMessage(error)).toBe(expected);
  });
  it("never repeats the raw error", () => {
    expect(authErrorMessage({ message: "pg error: relation auth.users" })).not.toMatch(
      /pg|relation/,
    );
  });
});
