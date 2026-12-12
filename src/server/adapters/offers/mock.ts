import type { OfferCategory, OffersAdapter, PartnerProduct, ReferralRequest } from "./types";
import { totalCost } from "./types";

type Draft = Omit<PartnerProduct, "totalCost" | "isExample">;

const drafts: Draft[] = [
  {
    id: "prod-rent-a",
    partnerId: "partner-a",
    partnerName: "Lender A (example)",
    licenceNumber: "[licence number]",
    regulator: "CBN",
    category: "loans_rent",
    name: "Rent loan",
    amount: 1200000,
    deposit: 0,
    monthly: 142000,
    termMonths: 12,
    rules: { minOnTimeMonths: 12, maxLate12m: 0 },
  },
  {
    id: "prod-salary-b",
    partnerId: "partner-b",
    partnerName: "Bank B (example)",
    licenceNumber: "[licence number]",
    regulator: "CBN",
    category: "loans_rent",
    name: "Salary loan",
    amount: 500000,
    deposit: 0,
    monthly: 97800,
    termMonths: 6,
    rules: { minOnTimeMonths: 6, maxLate12m: 1 },
  },
  {
    id: "prod-phone-f",
    partnerId: "partner-f",
    partnerName: "Store F (example)",
    licenceNumber: "[licence number]",
    regulator: "FCCPC",
    category: "phones_laptops",
    name: "Smartphone payment plan",
    amount: 250000,
    deposit: 50000,
    monthly: 38000,
    termMonths: 6,
    rules: { minOnTimeMonths: 3 },
  },
  {
    id: "prod-solar-g",
    partnerId: "partner-g",
    partnerName: "Solar G (example)",
    licenceNumber: "[licence number]",
    regulator: "[regulator]",
    category: "solar_power",
    name: "Pay-as-you-go home solar",
    amount: 300000,
    deposit: 30000,
    monthly: 25000,
    termMonths: 12,
    rules: {},
  },
];

const EXAMPLE_PRODUCTS: PartnerProduct[] = drafts.map((d) => ({
  ...d,
  totalCost: totalCost(d),
  isExample: true,
}));

/** Offers mock: EXAMPLE products only, and referrals that go nowhere. */
export class MockOffersAdapter implements OffersAdapter {
  readonly provider = "mock";
  private counter = 0;

  async listProducts(category?: OfferCategory): Promise<PartnerProduct[]> {
    return structuredClone(EXAMPLE_PRODUCTS.filter((p) => !category || p.category === category));
  }

  async sendReferral({ productId, consentId }: ReferralRequest) {
    if (!consentId) throw new Error("A referral needs the user's consent for this partner.");
    if (!EXAMPLE_PRODUCTS.some((p) => p.id === productId)) throw new RangeError("Unknown product.");
    return { partnerReference: `mock-ref-${++this.counter}`, status: "sent" as const };
  }
}
