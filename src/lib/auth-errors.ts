/**
 * Turns Supabase Auth errors into plain words that say what went wrong and what to do next.
 * Never shows the raw error to the person.
 */
export function authErrorMessage(
  error: { code?: string; status?: number; message?: string; name?: string } | null | undefined,
): string {
  const code = error?.code ?? "";
  if (error?.name === "AuthRetryableFetchError" || error?.status === 0) {
    return "We couldn't connect. Check your internet connection, then try again.";
  }
  const message = (error?.message ?? "").toLowerCase();
  if (code === "otp_expired" || message.includes("expired")) {
    return "That code has expired. Ask for a new one below.";
  }
  if (
    code === "invalid_credentials" ||
    code === "otp_invalid" ||
    message.includes("invalid") ||
    message.includes("token has")
  ) {
    return "That code isn't right. Check the text we sent and try again.";
  }
  if (
    code === "over_sms_send_rate_limit" ||
    code === "over_request_rate_limit" ||
    error?.status === 429
  ) {
    return "You've asked for a lot of codes. Wait a few minutes, then try again.";
  }
  if (message.includes("only request this after") || message.includes("for security purposes")) {
    return "We've just sent you a code. Wait a minute before asking for another.";
  }
  if (code === "phone_provider_disabled") {
    return "Sign-in by phone isn't switched on yet. Please try again later.";
  }
  if (code === "sms_send_failed" || code === "hook_timeout" || message.includes("sms")) {
    return "We couldn't send the text just now. Check your number, then try again in a minute.";
  }
  return "Something went wrong on our side. Please try again in a minute.";
}
