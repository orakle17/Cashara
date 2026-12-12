import type { Breadcrumb, ErrorEvent } from "@sentry/nextjs";
import { scrub } from "./scrub";

/**
 * Shared Sentry settings. Collect nothing personal (no user info, cookies, headers, bodies
 * or query strings), drop console breadcrumbs, and scrub every event before it is sent.
 */
export function sentryOptions(dsn: string) {
  return {
    dsn,
    tracesSampleRate: 0,
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      graphQL: { document: false, variables: false },
    },
    beforeSend: (event: ErrorEvent) => scrub(event),
    beforeBreadcrumb: (breadcrumb: Breadcrumb) =>
      breadcrumb.category === "console" ? null : scrub(breadcrumb),
  };
}
