import { en, type Messages } from "@/i18n/en";

/**
 * Turns Supabase Auth errors into plain words that say what went wrong and what to do next.
 * Never shows the raw error to the person.
 */
export function authErrorMessage(
  error: { code?: string; status?: number; message?: string; name?: string } | null | undefined,
  m: Messages["authErrors"] = en.authErrors,
): string {
  const code = error?.code ?? "";
  if (error?.name === "AuthRetryableFetchError" || error?.status === 0) {
    return m.offline;
  }
  const message = (error?.message ?? "").toLowerCase();
  if (code === "otp_expired" || message.includes("expired")) {
    return m.expired;
  }
  if (
    code === "invalid_credentials" ||
    code === "otp_invalid" ||
    message.includes("invalid") ||
    message.includes("token has")
  ) {
    return m.wrongCode;
  }
  if (
    code === "over_sms_send_rate_limit" ||
    code === "over_request_rate_limit" ||
    error?.status === 429
  ) {
    return m.tooMany;
  }
  if (message.includes("only request this after") || message.includes("for security purposes")) {
    return m.justSent;
  }
  if (code === "phone_provider_disabled") {
    return m.phoneOff;
  }
  if (code === "sms_send_failed" || code === "hook_timeout" || message.includes("sms")) {
    return m.smsFailed;
  }
  return m.other;
}
