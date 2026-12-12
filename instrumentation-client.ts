import { sentryOptions } from "@/lib/sentry-options";

// Error tracking is off unless a DSN is set. Sentry's code is only downloaded when it is,
// so people on slow data don't pay for it. Personal data is never collected and is scrubbed.
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
if (dsn) {
  void import("@sentry/nextjs").then((Sentry) => Sentry.init(sentryOptions(dsn)));
}
