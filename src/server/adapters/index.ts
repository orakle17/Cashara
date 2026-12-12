import "server-only";
import { readConfig, type AppConfig } from "@/server/config";
import type { AiAdapter } from "./ai/types";
import { MockAiAdapter } from "./ai/mock";
import type { BureauAdapter } from "./bureau/types";
import { MockBureauAdapter } from "./bureau/mock";
import type { IdentityAdapter } from "./identity/types";
import { MockIdentityAdapter } from "./identity/mock";
import type { MessagingAdapter } from "./messaging/types";
import { MockMessagingAdapter } from "./messaging/mock";
import type { OffersAdapter } from "./offers/types";
import { MockOffersAdapter } from "./offers/mock";
import type { PaymentsAdapter } from "./payments/types";
import { MockPaymentsAdapter } from "./payments/mock";
import type { PreapprovalAdapter } from "./preapproval/types";
import { MockPreapprovalAdapter } from "./preapproval/mock";
import type { SmsAdapter } from "./sms/types";
import { MockSmsAdapter } from "./sms/mock";

export interface Adapters {
  sms: SmsAdapter;
  identity: IdentityAdapter;
  bureau: BureauAdapter;
  offers: OffersAdapter;
  preapproval: PreapprovalAdapter;
  payments: PaymentsAdapter;
  messaging: MessagingAdapter;
  ai: AiAdapter;
}

/**
 * Builds one adapter per outside service from the config. Screens and server actions get
 * services only from here: nothing else may call a provider directly. When a real provider
 * is added, it is chosen here by its setting.
 */
export function createAdapters(config: AppConfig): Adapters {
  const pick = <T>(service: keyof Adapters, options: Record<string, () => T>): T => {
    const make = options[config.providers[service]];
    if (!make)
      throw new Error(`No adapter for ${service} provider "${config.providers[service]}".`);
    return make();
  };
  return {
    sms: pick("sms", { mock: () => new MockSmsAdapter() }),
    identity: pick("identity", { mock: () => new MockIdentityAdapter() }),
    bureau: pick("bureau", { mock: () => new MockBureauAdapter() }),
    offers: pick("offers", { mock: () => new MockOffersAdapter() }),
    preapproval: pick("preapproval", { mock: () => new MockPreapprovalAdapter() }),
    payments: pick("payments", { mock: () => new MockPaymentsAdapter() }),
    messaging: pick("messaging", { mock: () => new MockMessagingAdapter() }),
    ai: pick("ai", { mock: () => new MockAiAdapter() }),
  };
}

let cached: { config: AppConfig; adapters: Adapters } | undefined;

export function getConfig(): AppConfig {
  return (cached ??= build()).config;
}

export function getAdapters(): Adapters {
  return (cached ??= build()).adapters;
}

function build() {
  const config = readConfig(process.env);
  return { config, adapters: createAdapters(config) };
}
