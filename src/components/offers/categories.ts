import type { IconName } from "@/components/Icon";
import type { OfferCategory } from "@/domain/offers/search";

/** Each category's icon and tint on the Offers tab (Redesign canvas, screen 6). */
export const CATEGORY_LOOK: Record<OfferCategory, { icon: IconName; tint: string }> = {
  loans_rent: { icon: "home", tint: "bg-mint" },
  phones_laptops: { icon: "phone", tint: "bg-lilac" },
  solar_power: { icon: "solar", tint: "bg-lemon" },
  cars: { icon: "car", tint: "bg-sky" },
  homes: { icon: "building", tint: "bg-peach" },
  business: { icon: "briefcase", tint: "bg-mint-light" },
};
