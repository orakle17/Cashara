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

export interface AppConfig {
  providers: Record<Service, string>;
  features: Record<Feature, boolean>;
  /** BVN or NIN. Must be confirmed before launch (docs/SPEC.md → Must be confirmed before launch). */
  identityNumber: IdentityNumberType;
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
    const value = (env[key] ?? "on").trim().toLowerCase();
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

  return { providers, features, identityNumber: identityNumber as IdentityNumberType };
}
