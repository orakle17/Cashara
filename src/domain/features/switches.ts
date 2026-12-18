/**
 * Partner features, switched on and off by an administrator in Team admin → Switches
 * (stored in feature_switches). Each needs a reason, and on the live app a feature can't go on
 * while its service is still the mock, so example data never reaches real people.
 */
import type { AppConfig, Feature, Service } from "@/server/config";

export type Features = Record<Feature, boolean>;

/** Everything off: what the app uses when it can't read the switches. */
export const ALL_OFF: Features = {
  credit_builder: false,
  offers: false,
  preapproval: false,
  payments: false,
};

export const FEATURE_INFO: Record<
  Feature,
  { label: string; what: string; whenOff: string; service: Service; built: boolean }
> = {
  offers: {
    label: "Offers",
    what: "Search, offers with full costs, and going to a lender's website.",
    whenOff: "The Offers tab says offers are coming soon. Starter offers on Build are hidden.",
    service: "offers",
    built: true,
  },
  credit_builder: {
    label: "Credit builder",
    what: "A partner's credit builder on the Build tab.",
    whenOff: "Build says a credit builder is coming soon, and people can join the waiting list.",
    service: "offers",
    built: true,
  },
  preapproval: {
    label: "Lender checks",
    what: "\u201cCheck with the lender\u201d on offers whose lender offers its own check.",
    whenOff: "Offers go straight to the lender's website, with no check first.",
    service: "preapproval",
    built: true,
  },
  payments: {
    label: "Premium and payments",
    what: "A paid tier with more frequent report updates.",
    whenOff: "Nothing about premium is shown.",
    service: "payments",
    built: false,
  },
};

/** Why a feature can't be switched on right now, or null if it can. */
export function cantSwitchOn(feature: Feature, config: AppConfig): string | null {
  const info = FEATURE_INFO[feature];
  if (!info.built) return "This isn't built yet.";
  if (config.environment === "live" && config.providers[info.service] === "mock")
    return "Connect a real partner first. On the live app, a feature can't show example data.";
  return null;
}

/** The reason typed when switching: 3 to 200 characters. */
export function readReason(
  value: string,
): { ok: true; reason: string } | { ok: false; error: string } {
  const reason = value.trim().replace(/\s+/g, " ");
  if (reason.length < 3)
    return {
      ok: false,
      error: "Say why, for example \u201cPartner agreement signed 3 February\u201d.",
    };
  if (reason.length > 200) return { ok: false, error: "Keep the reason under 200 characters." };
  return { ok: true, reason };
}
