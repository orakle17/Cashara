/**
 * Checking what the team types into the partner and product forms. Totals are never typed:
 * a plan's comes from its deposit, monthly and term; a loan's from each search.
 */
import { parseNaira } from "@/domain/pilot/entry";
import type { EligibilityRules } from "./eligibility";
import { isOfferCategory, type OfferCategory } from "./search";

export const PARTNER_TYPES = [
  { value: "lender", label: "Lender" },
  { value: "bank", label: "Bank" },
  { value: "mfb", label: "Microfinance bank" },
  { value: "store", label: "Store" },
  { value: "solar_provider", label: "Solar provider" },
  { value: "credit_builder", label: "Credit builder" },
  { value: "other", label: "Other" },
] as const;

export const PARTNER_STATUSES = [
  { value: "example", label: "Example (test builds only)" },
  { value: "pending", label: "Pending (not shown)" },
  { value: "active", label: "Active (shown)" },
  { value: "paused", label: "Paused (not shown)" },
] as const;

export type Errors = Record<string, string>;

export interface PartnerFields {
  name: string;
  type: string;
  licence_number: string | null;
  regulator: string | null;
  status: string;
  is_example: boolean;
}

export function readPartnerForm(
  f: Record<string, string>,
): { ok: true; row: PartnerFields } | { ok: false; errors: Errors } {
  const errors: Errors = {};
  const name = (f.name ?? "").trim();
  if (name.length < 2 || name.length > 80) errors.name = "Type the partner's name.";
  if (!PARTNER_TYPES.some((t) => t.value === f.type)) errors.type = "Choose a type.";
  if (!PARTNER_STATUSES.some((s) => s.value === f.status)) errors.status = "Choose a status.";
  const isExample = f.status === "example";
  if (isExample && !/\(example\)$/i.test(name))
    errors.name = 'An example partner\'s name must end in "(example)".';
  if (!isExample && /example/i.test(name))
    errors.name = 'Only example partners can have "example" in their name.';
  const licence = (f.licence_number ?? "").trim();
  const regulator = (f.regulator ?? "").trim();
  if (f.status === "active" && (!licence || licence.startsWith("[") || !regulator)) {
    errors.licence_number =
      "A partner shown to real people needs its licence number and regulator.";
  }
  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    row: {
      name,
      type: f.type as string,
      licence_number: licence || null,
      regulator: regulator || null,
      status: f.status as string,
      is_example: isExample,
    },
  };
}

export interface ProductFields {
  partner_id: string;
  category: OfferCategory;
  name: string;
  description: string | null;
  pricing: "plan" | "loan" | "builder";
  amount: number | null;
  deposit: number;
  monthly: number | null;
  term_months: number | null;
  min_amount: number | null;
  max_amount: number | null;
  min_term: number | null;
  max_term: number | null;
  monthly_rate_pct: number | null;
  upfront_fee_pct: number;
  interest_method: "flat" | "reducing";
  fee_amount: number;
  reports_to_crc: boolean;
  preapproval: boolean;
  preapproval_needs_id: boolean;
  check_shows_on_report: "no" | "yes" | "unknown";
  rules: EligibilityRules;
  apply_url: string | null;
  active: boolean;
}

const wholeNumber = (v: string | undefined) =>
  v && /^\d{1,4}$/.test(v.trim()) ? Number(v.trim()) : null;
const percent = (v: string | undefined) =>
  v && /^\d{1,2}(\.\d{1,3})?$/.test(v.trim()) ? Number(v.trim()) : null;

export function readProductForm(
  f: Record<string, string>,
): { ok: true; row: ProductFields } | { ok: false; errors: Errors } {
  const errors: Errors = {};
  const name = (f.name ?? "").trim();
  if (name.length < 2 || name.length > 80) errors.name = "Type the product's name.";
  if (!f.partner_id) errors.partner_id = "Choose the partner.";
  if (!isOfferCategory(f.category) && f.category !== "credit_builder")
    errors.category = "Choose a category.";
  const pricing = f.pricing === "loan" ? "loan" : f.pricing === "builder" ? "builder" : "plan";
  if ((pricing === "builder") !== (f.category === "credit_builder")) {
    errors.pricing =
      "A credit builder is priced as a credit builder, and only credit builders are.";
  }
  const row: Partial<ProductFields> = {
    partner_id: f.partner_id,
    category: f.category as OfferCategory,
    name,
    description: (f.description ?? "").trim().slice(0, 300) || null,
    pricing,
    amount: null,
    deposit: 0,
    monthly: null,
    term_months: null,
    min_amount: null,
    max_amount: null,
    min_term: null,
    max_term: null,
    monthly_rate_pct: null,
    upfront_fee_pct: 0,
    interest_method: f.interest_method === "reducing" ? "reducing" : "flat",
    fee_amount: 0,
    reports_to_crc: f.reports_to_crc === "on",
    preapproval: f.preapproval === "on",
    preapproval_needs_id: f.preapproval_needs_id === "on",
    check_shows_on_report:
      f.check_shows_on_report === "no" || f.check_shows_on_report === "yes"
        ? f.check_shows_on_report
        : "unknown",
    active: f.active === "on",
  };
  if (pricing === "builder") {
    row.amount = parseNaira(f.amount ?? "");
    row.monthly = parseNaira(f.monthly ?? "");
    row.term_months = wholeNumber(f.term_months);
    row.fee_amount = parseNaira(f.fee_amount || "0") ?? NaN;
    if (row.amount === null) errors.amount = "Type the amount held for the person, in naira.";
    if (row.monthly === null) errors.monthly = "Type the monthly payment in naira.";
    if (!row.term_months) errors.term_months = "Type the number of months.";
    if (Number.isNaN(row.fee_amount)) errors.fee_amount = "Type the fee in naira, or 0.";
    if (
      row.amount !== null &&
      row.monthly !== null &&
      row.term_months &&
      row.monthly * row.term_months < row.amount
    ) {
      errors.monthly =
        "Every monthly payment together comes to less than the amount held. Check the numbers.";
    }
    if (!row.reports_to_crc)
      errors.reports_to_crc =
        "A credit builder must report every payment to CRC. Tick it only once the partner confirms.";
  } else if (pricing === "plan") {
    row.amount = parseNaira(f.amount ?? "");
    row.deposit = parseNaira(f.deposit || "0") ?? NaN;
    row.monthly = parseNaira(f.monthly ?? "");
    row.term_months = wholeNumber(f.term_months);
    if (row.amount === null) errors.amount = "Type the price in naira.";
    if (Number.isNaN(row.deposit)) errors.deposit = "Type the deposit in naira, or 0.";
    if (row.monthly === null) errors.monthly = "Type the monthly payment in naira.";
    if (!row.term_months) errors.term_months = "Type the number of months.";
    if (
      row.amount !== null &&
      row.monthly !== null &&
      row.term_months &&
      !Number.isNaN(row.deposit) &&
      row.deposit + row.monthly * row.term_months < row.amount
    ) {
      errors.monthly =
        "Deposit plus every monthly payment comes to less than the price. Check the numbers.";
    }
  } else {
    row.min_amount = parseNaira(f.min_amount ?? "");
    row.max_amount = parseNaira(f.max_amount ?? "");
    row.min_term = wholeNumber(f.min_term);
    row.max_term = wholeNumber(f.max_term);
    row.monthly_rate_pct = percent(f.monthly_rate_pct);
    row.upfront_fee_pct = percent(f.upfront_fee_pct || "0") ?? NaN;
    if (!row.min_amount) errors.min_amount = "Type the smallest amount in naira.";
    if (row.max_amount === null || (row.min_amount && row.max_amount < row.min_amount))
      errors.max_amount = "Type the largest amount: at least the smallest.";
    if (!row.min_term) errors.min_term = "Type the shortest term in months.";
    if (!row.max_term || (row.min_term && row.max_term < row.min_term))
      errors.max_term = "Type the longest term: at least the shortest.";
    if (row.monthly_rate_pct === null || row.monthly_rate_pct > 30)
      errors.monthly_rate_pct = "Type the monthly interest rate, like 4 or 2.5.";
    if (f.interest_method !== "flat" && f.interest_method !== "reducing") {
      errors.interest_method = "Choose how the lender charges interest.";
    }
    if (Number.isNaN(row.upfront_fee_pct) || (row.upfront_fee_pct ?? 0) > 20)
      errors.upfront_fee_pct = "Type the upfront fee as a percentage, or 0.";
  }
  const rules: EligibilityRules = {};
  const n = (key: keyof EligibilityRules) => {
    const v = (f[`rule_${key}`] ?? "").trim();
    if (!v) return undefined;
    const num = wholeNumber(v);
    if (num === null) errors[`rule_${key}`] = "Type a whole number, or leave it empty.";
    return num ?? undefined;
  };
  const onTime = n("minOnTimeMonths");
  if (onTime !== undefined) rules.minOnTimeMonths = onTime;
  const late = n("maxLate12m");
  if (late !== undefined) rules.maxLate12m = late;
  const score = n("minScore");
  if (score !== undefined) {
    if (score < 300 || score > 850) errors.rule_minScore = "Scores run from 300 to 850.";
    rules.minScore = score;
  }
  if (f.rule_noUnpaidAccounts === "on") rules.noUnpaidAccounts = true;
  const asks = (["income", "employment", "address"] as const).filter((a) => f[`ask_${a}`] === "on");
  if (asks.length) rules.asks = asks;
  row.rules = rules;
  const url = (f.apply_url ?? "").trim();
  if (url && !/^https:\/\/[^\s]+$/.test(url) && !url.startsWith("/offers/example-lender")) {
    errors.apply_url = "The apply link must start with https://";
  }
  row.apply_url = url || null;
  if (row.active && !row.apply_url)
    errors.apply_url = "An active product needs the partner's apply link.";
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, row: row as ProductFields };
}
