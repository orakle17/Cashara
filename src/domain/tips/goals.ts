/**
 * Goals a person can choose, and what each needs. The record lengths are EXAMPLES until
 * partner lenders share their real rules (docs/SPEC.md → Offers engine).
 */
export const GOAL_CATEGORIES = [
  "loans_rent",
  "phones_laptops",
  "solar_power",
  "cars",
  "homes",
  "business",
] as const;
export type GoalCategory = (typeof GOAL_CATEGORIES)[number];

export interface GoalInfo {
  category: GoalCategory;
  /** Tile label: "Loan or rent". */
  label: string;
  /** In a sentence: "a loan or rent loan". */
  noun: string;
  /** Months of on-time payments lenders usually look for (EXAMPLE). */
  monthsNeeded: number;
}

export const GOALS: Record<GoalCategory, GoalInfo> = {
  loans_rent: {
    category: "loans_rent",
    label: "Loan or rent",
    noun: "a loan or rent loan",
    monthsNeeded: 12,
  },
  phones_laptops: {
    category: "phones_laptops",
    label: "Phone or laptop",
    noun: "a phone or laptop plan",
    monthsNeeded: 3,
  },
  solar_power: {
    category: "solar_power",
    label: "Solar and power",
    noun: "a solar plan",
    monthsNeeded: 0,
  },
  cars: { category: "cars", label: "Car", noun: "car finance", monthsNeeded: 12 },
  homes: { category: "homes", label: "Home", noun: "a home loan", monthsNeeded: 12 },
  business: { category: "business", label: "Business", noun: "business finance", monthsNeeded: 12 },
};

export function isGoalCategory(value: unknown): value is GoalCategory {
  return typeof value === "string" && (GOAL_CATEGORIES as readonly string[]).includes(value);
}
