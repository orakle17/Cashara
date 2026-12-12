export type OfferCategory =
  "loans_rent" | "phones_laptops" | "solar_power" | "cars" | "homes" | "business";

export interface PartnerProduct {
  id: string;
  partnerId: string;
  partnerName: string;
  licenceNumber: string;
  regulator: string;
  category: OfferCategory;
  name: string;
  amount: number;
  deposit: number;
  monthly: number;
  termMonths: number;
  /** Always deposit + monthly × term; checked by totalCost(). */
  totalCost: number;
  /** Eligibility rules as data (Milestone 9). */
  rules: Record<string, unknown>;
  /** True for sample products shown before any partner is signed. */
  isExample: boolean;
}

export interface ReferralRequest {
  productId: string;
  /** The consent naming this partner and what is shared. */
  consentId: string;
}

export interface OffersAdapter {
  readonly provider: string;
  listProducts(category?: OfferCategory): Promise<PartnerProduct[]>;
  sendReferral(request: ReferralRequest): Promise<{ partnerReference: string; status: "sent" }>;
}

/** The total a person pays: deposit plus every monthly payment. */
export function totalCost(
  product: Pick<PartnerProduct, "deposit" | "monthly" | "termMonths">,
): number {
  const { deposit, monthly, termMonths } = product;
  if ([deposit, monthly, termMonths].some((n) => !Number.isFinite(n) || n < 0)) {
    throw new RangeError("Deposit, monthly payment and term must be zero or more.");
  }
  if (!Number.isInteger(termMonths)) throw new RangeError("Term must be a whole number of months.");
  return deposit + monthly * termMonths;
}
