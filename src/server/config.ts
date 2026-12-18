import { IDENTITY_NUMBER_TYPES, type IdentityNumberType } from "@/lib/identity-number";

/**
 * Which provider each outside service uses, and which partner features are switched on.
 * Read from environment variables (see .env.example). Every service runs on "mock" until
 * its contract is signed; a real provider is added as a new option here, never in screens.
 */

export const SERVICES = [
  "sms",
  "identity",
  "bureau",
  "offers",
  "preapproval",
  "payments",
  "messaging",
  "ai",
] as const;
export type Service = (typeof SERVICES)[number];

export const PROVIDERS: Record<Service, readonly string[]> = {
  sms: ["mock"],
  identity: ["mock"],
  bureau: ["mock"],
  offers: ["mock"],
  preapproval: ["mock"],
  payments: ["mock"],
  messaging: ["mock"],
  ai: ["mock"],
};

export const FEATURES = ["credit_builder", "offers", "preapproval", "payments"] as const;
export type Feature = (typeof FEATURES)[number];

/**
 * Features that stay off unless switched on. The lender's own check is an optional extra for
 * a partner that offers one; the usual way to apply is straight to the lender's site.
 */
const OFF_UNLESS_SET: readonly Feature[] = ["preapproval"];

/**
 * How people can get their report into Cashara. "bureau": Cashara pulls it from CRC with
 * their BVN or NIN. "upload": they upload the self-enquiry report they got from CRC, and the
 * team types it in (the pilot, until the CRC agreement is live). Set to "bureau" once CRC is live.
 */
export const REPORT_ROUTES = ["bureau", "upload"] as const;
export type ReportRoute = (typeof REPORT_ROUTES)[number];

export interface AppConfig {
  providers: Record<Service, string>;
  features: Record<Feature, boolean>;
  /** BVN or NIN. Must be confirmed before launch (docs/SPEC.md → Must be confirmed before launch). */
  identityNumber: IdentityNumberType;
  /** Which ways to get a report sign-up offers (CASHARA_REPORT_ROUTES, comma-separated). */
  reportRoutes: ReportRoute[];
  /**
   * "test" for previews and the test database; "live" for real users. In "live", the app stays
   * closed to sign-ups until every launch check passes (Team admin → Launch readiness).
   */
  environment: "test" | "live";
}

type Env = Record<string, string | undefined>;

export class ConfigError extends Error {
  override name = "ConfigError";
}

export function readConfig(env: Env): AppConfig {
  const providers = {} as Record<Service, string>;
  for (const service of SERVICES) {
    const key = `CASHARA_${service.toUpperCase()}_PROVIDER`;
    const value = (env[key] ?? "mock").trim().toLowerCase();
    if (!PROVIDERS[service].includes(value)) {
      throw new ConfigError(
        `${key} is "${value}", but only ${PROVIDERS[service].join(", ")} is available for ${service}.`,
      );
    }
    providers[service] = value;
  }

  const features = {} as Record<Feature, boolean>;
  for (const feature of FEATURES) {
    const key = `CASHARA_FEATURE_${feature.toUpperCase()}`;
    const fallback = OFF_UNLESS_SET.includes(feature) ? "off" : "on";
    const value = (env[key] ?? fallback).trim().toLowerCase();
    if (value !== "on" && value !== "off") {
      throw new ConfigError(`${key} must be "on" or "off", not "${value}".`);
    }
    features[feature] = value === "on";
  }

  const identityNumber = (env.CASHARA_IDENTITY_NUMBER ?? "bvn").trim().toLowerCase();
  if (!(IDENTITY_NUMBER_TYPES as readonly string[]).includes(identityNumber)) {
    throw new ConfigError(
      `CASHARA_IDENTITY_NUMBER must be ${IDENTITY_NUMBER_TYPES.join(" or ")}, not "${identityNumber}".`,
    );
  }

  const routes = (env.CASHARA_REPORT_ROUTES ?? "bureau,upload")
    .split(",")
    .map((r) => r.trim().toLowerCase())
    .filter(Boolean);
  const unknown = routes.find((r) => !(REPORT_ROUTES as readonly string[]).includes(r));
  if (unknown || routes.length === 0) {
    throw new ConfigError(
      `CASHARA_REPORT_ROUTES must list ${REPORT_ROUTES.join(" and/or ")}, not "${env.CASHARA_REPORT_ROUTES}".`,
    );
  }

  const environment = (env.CASHARA_ENVIRONMENT ?? "test").trim().toLowerCase();
  if (environment !== "test" && environment !== "live") {
    throw new ConfigError(`CASHARA_ENVIRONMENT must be "test" or "live", not "${environment}".`);
  }

  return {
    providers,
    features,
    identityNumber: identityNumber as IdentityNumberType,
    reportRoutes: [...new Set(routes)] as ReportRoute[],
    environment,
  };
}
