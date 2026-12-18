/**
 * The "Let's find the best … for you" screen: what each category asks, and checking answers.
 * Take-home pay and spending are optional and only ever used for the search in hand.
 */
import { parseNaira } from "@/domain/pilot/entry";
import { en, type Messages } from "@/i18n/en";

export const OFFER_CATEGORIES = [
  "loans_rent",
  "phones_laptops",
  "solar_power",
  "cars",
  "homes",
  "business",
] as const;
export type OfferCategory = (typeof OFFER_CATEGORIES)[number];

export function isOfferCategory(value: unknown): value is OfferCategory {
  return typeof value === "string" && (OFFER_CATEGORIES as readonly string[]).includes(value);
}

export interface CategorySearch {
  /** Tile and heading: "Loans and rent". */
  label: string;
  /** "Let's find the best loan for you". */
  noun: string;
  purposeQuestion: string;
  purposes: Array<{ value: string; label: string }>;
  amountQuestion: string;
  amounts: number[];
  terms: number[];
  /** Plans have a fixed price and term: the amount is a budget and there's no term question. */
  plans: boolean;
}

export const CATEGORY_SEARCH: Record<OfferCategory, CategorySearch> = {
  loans_rent: {
    label: "Loans and rent",
    noun: "loan",
    purposeQuestion: "What will you use this loan for?",
    purposes: [
      { value: "debts", label: "Pay off other debts" },
      { value: "rent", label: "Rent" },
      { value: "school_fees", label: "School fees" },
      { value: "medical", label: "Medical bills" },
      { value: "home", label: "Home improvement" },
      { value: "wedding", label: "Wedding or event" },
      { value: "other", label: "Other" },
    ],
    amountQuestion: "How much would you like to borrow?",
    amounts: [100000, 250000, 500000, 1000000],
    terms: [3, 6, 9, 12, 18, 24, 36],
    plans: false,
  },
  phones_laptops: {
    label: "Phones and laptops",
    noun: "payment plan",
    purposeQuestion: "What do you need?",
    purposes: [
      { value: "phone", label: "A phone" },
      { value: "laptop", label: "A laptop" },
      { value: "other", label: "Something else" },
    ],
    amountQuestion: "What's your budget?",
    amounts: [150000, 300000, 600000, 1000000],
    terms: [],
    plans: true,
  },
  solar_power: {
    label: "Solar and power",
    noun: "solar plan",
    purposeQuestion: "Where is it for?",
    purposes: [
      { value: "home", label: "My home" },
      { value: "shop", label: "My shop or business" },
      { value: "both", label: "Both" },
    ],
    amountQuestion: "What's your budget?",
    amounts: [200000, 400000, 800000, 1500000],
    terms: [],
    plans: true,
  },
  cars: {
    label: "Cars",
    noun: "car loan",
    purposeQuestion: "What kind of car?",
    purposes: [
      { value: "new", label: "New" },
      { value: "used", label: "Used" },
      { value: "work", label: "For work (taxi or ride-hailing)" },
    ],
    amountQuestion: "How much would you like to borrow?",
    amounts: [2000000, 4000000, 6000000, 10000000],
    terms: [12, 24, 36, 48, 60, 72],
    plans: false,
  },
  homes: {
    label: "Homes",
    noun: "home loan",
    purposeQuestion: "What's it for?",
    purposes: [
      { value: "buy", label: "Buying a home" },
      { value: "build", label: "Building a home" },
      { value: "finish", label: "Finishing or improving a home" },
    ],
    amountQuestion: "How much would you like to borrow?",
    amounts: [5000000, 10000000, 20000000, 40000000],
    terms: [12, 24, 36, 60, 120, 180, 240, 300],
    plans: false,
  },
  business: {
    label: "Business",
    noun: "business loan",
    purposeQuestion: "What will you use it for?",
    purposes: [
      { value: "stock", label: "Stock" },
      { value: "equipment", label: "Equipment" },
      { value: "running_costs", label: "Running costs" },
      { value: "other", label: "Other" },
    ],
    amountQuestion: "How much would you like to borrow?",
    amounts: [200000, 500000, 1000000, 3000000],
    terms: [3, 6, 9, 12, 18, 24, 36, 48, 60],
    plans: false,
  },
};

export interface OfferSearch {
  category: OfferCategory;
  purpose: string;
  amount: number;
  termMonths: number | null;
  /** Optional, for this search only: never stored or shared. */
  takeHome: number | null;
  spending: number | null;
}

export type SearchErrors = Partial<
  Record<"purpose" | "amount" | "term" | "takeHome" | "spending", string>
>;

/** A category's words (label, questions, purposes) in the chosen language. */
export function categoryWords(
  category: OfferCategory,
  m: Messages["offerWords"] = en.offerWords,
): Pick<CategorySearch, "label" | "noun" | "purposeQuestion" | "purposes" | "amountQuestion"> {
  const w = m.categories[category];
  const labels: Record<string, string> = w.purposes;
  return {
    label: w.label,
    noun: w.noun,
    purposeQuestion: w.purposeQuestion,
    amountQuestion: w.amountQuestion,
    purposes: CATEGORY_SEARCH[category].purposes.map((p) => ({
      value: p.value,
      label: labels[p.value] ?? p.label,
    })),
  };
}

export function readSearch(
  category: OfferCategory,
  input: {
    purpose?: string;
    amount?: string;
    otherAmount?: string;
    term?: string;
    takeHome?: string;
    spending?: string;
  },
  m: Messages["offerWords"]["searchErrors"] = en.offerWords.searchErrors,
): { ok: true; search: OfferSearch } | { ok: false; errors: SearchErrors } {
  const config = CATEGORY_SEARCH[category];
  const errors: SearchErrors = {};
  const purpose = input.purpose ?? "";
  if (!config.purposes.some((p) => p.value === purpose)) errors.purpose = m.purpose;
  const rawAmount = input.amount === "other" ? (input.otherAmount ?? "") : (input.amount ?? "");
  const amount = parseNaira(rawAmount);
  if (amount === null || amount < 1000) errors.amount = m.amount;
  else if (amount > 100_000_000) errors.amount = m.tooBig;
  let termMonths: number | null = null;
  if (!config.plans) {
    termMonths = Number(input.term);
    if (!config.terms.includes(termMonths)) errors.term = m.term;
  }
  const optional = (value: string | undefined, key: "takeHome" | "spending") => {
    if (!value?.trim()) return null;
    const n = parseNaira(value);
    if (n === null) errors[key] = m.optional;
    return n;
  };
  const takeHome = optional(input.takeHome, "takeHome");
  const spending = optional(input.spending, "spending");
  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    search: { category, purpose, amount: amount as number, termMonths, takeHome, spending },
  };
}

/** "3 months", "1 year", "18 months", "2 years". */
export function termLabel(months: number): string {
  if (months % 12 === 0) return `${months / 12} ${months === 12 ? "year" : "years"}`;
  return `${months} ${months === 1 ? "month" : "months"}`;
}
