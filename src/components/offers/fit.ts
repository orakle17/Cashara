import type { FitLabel } from "@/domain/offers/eligibility";

export const FIT_STYLE: Record<FitLabel, { pill: string; dot: string }> = {
  likely: { pill: "bg-mint-light text-brand-text", dot: "bg-status-good" },
  good_chance: { pill: "bg-lemon text-[#6b4a00]", dot: "bg-status-near" },
  not_yet: { pill: "bg-track text-muted-strong", dot: "bg-muted" },
};
