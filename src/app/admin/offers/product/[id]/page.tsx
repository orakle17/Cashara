import { getFeatures } from "@/server/features";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { checkFit, FIT_TEXT, fitProfile, parseRules } from "@/domain/offers/eligibility";
import { CATEGORY_SEARCH, OFFER_CATEGORIES } from "@/domain/offers/search";
import { logView, requireStaff } from "@/server/admin/staff";
import { SAMPLE_USERS, loadSampleReport } from "@/server/sample-users";
import { createAdminClient } from "@/server/supabase/admin";
import { AdminHeader } from "../../../AdminHeader";
import { saveProduct } from "../../actions";
import { AdminForm } from "../../forms";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Product" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> };

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));

export default async function ProductPage({ params, searchParams }: Props) {
  const staff = await requireStaff();
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);
  const isNew = id === "new";
  const admin = createAdminClient();
  const { data: partners } = await admin.from("partners").select("id, name").order("name");
  let initial: Record<string, string> = {
    pricing: "loan",
    upfront_fee_pct: "0",
    deposit: "0",
    interest_method: "flat",
  };
  let rules = parseRules({});
  if (!isNew) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
    const { data: p } = await admin.from("products").select("*").eq("id", id).maybeSingle();
    if (!p) notFound();
    await logView(staff, "products", p.id);
    rules = parseRules(p.rules);
    initial = {
      partner_id: p.partner_id,
      category: p.category,
      name: p.name,
      description: str(p.description),
      pricing: p.pricing,
      amount: str(p.amount),
      deposit: str(p.deposit),
      monthly: str(p.monthly),
      term_months: str(p.term_months),
      min_amount: str(p.min_amount),
      max_amount: str(p.max_amount),
      min_term: str(p.min_term),
      max_term: str(p.max_term),
      monthly_rate_pct: str(p.monthly_rate_pct),
      upfront_fee_pct: str(p.upfront_fee_pct),
      interest_method: p.interest_method,
      fee_amount: str(p.fee_amount),
      reports_to_crc: p.reports_to_crc ? "on" : "",
      preapproval: p.preapproval ? "on" : "",
      preapproval_needs_id: p.preapproval_needs_id ? "on" : "",
      check_shows_on_report: p.check_shows_on_report,
      rule_minOnTimeMonths: str(rules.minOnTimeMonths),
      rule_maxLate12m: str(rules.maxLate12m),
      rule_minScore: str(rules.minScore),
      rule_noUnpaidAccounts: rules.noUnpaidAccounts ? "on" : "",
      ask_income: rules.asks?.includes("income") ? "on" : "",
      ask_employment: rules.asks?.includes("employment") ? "on" : "",
      ask_address: rules.asks?.includes("address") ? "on" : "",
      apply_url: str(p.apply_url),
      active: p.active ? "on" : "",
    };
  }
  // How the three example people fit the saved rules.
  const preview = isNew
    ? []
    : await Promise.all(
        SAMPLE_USERS.map(async (u) => {
          const r = await loadSampleReport(u);
          const fit = checkFit(rules, fitProfile(r.status === "found" ? r.report : null));
          return {
            name: `${u.firstName} (${u.caseLabel})`,
            label: FIT_TEXT[fit.label],
            reason: fit.reason,
          };
        }),
      );
  return (
    <>
      <AdminHeader staff={staff} back={{ href: "/admin/offers", label: "Offers" }} />
      <main className="flex flex-col gap-4 px-5 pt-5 pb-10">
        <h1 className="text-[26px] leading-[1.15] font-extrabold">
          {isNew ? "Add a product" : initial.name}
        </h1>
        {saved && (
          <p role="status" className="rounded-[18px] bg-mint-light px-4 py-3 text-sm font-semibold">
            Saved.
          </p>
        )}
        {preview.length > 0 && (
          <section className="flex flex-col gap-1.5 rounded-3xl bg-lilac p-4">
            <h2 className="text-[17px] font-extrabold">How the examples fit these rules</h2>
            {preview.map((p) => (
              <p key={p.name} className="text-sm">
                <span className="font-extrabold">{p.name}:</span> {p.label}
                {p.reason ? `. ${p.reason}.` : ""}
              </p>
            ))}
          </section>
        )}
        <AdminForm
          action={saveProduct.bind(null, isNew ? null : id)}
          initial={initial}
          readOnly={staff.role !== "administrator"}
          submit={isNew ? "Add product" : "Save"}
          fields={[
            {
              kind: "select",
              name: "partner_id",
              label: "Partner",
              options: (partners ?? []).map((p) => ({ value: p.id, label: p.name })),
            },
            {
              kind: "select",
              name: "category",
              label: "Category",
              options: [
                ...OFFER_CATEGORIES.map((c) => ({ value: c, label: CATEGORY_SEARCH[c].label })),
                { value: "credit_builder", label: "Credit builder (shown on Build)" },
              ],
            },
            { kind: "text", name: "name", label: "Product name" },
            { kind: "textarea", name: "description", label: "One line about it (optional)" },
            {
              kind: "select",
              name: "pricing",
              label: "How it's priced",
              options: [
                { value: "loan", label: "Loan: amount and term chosen by the person" },
                { value: "plan", label: "Plan: fixed price, deposit and monthly payments" },
                {
                  value: "builder",
                  label: "Credit builder: amount held, paid monthly, given back",
                },
              ],
            },
            { kind: "heading", label: "For a loan", hint: "Leave empty for a plan." },
            {
              kind: "text",
              name: "min_amount",
              label: "Smallest amount (₦)",
              inputMode: "numeric",
            },
            { kind: "text", name: "max_amount", label: "Largest amount (₦)", inputMode: "numeric" },
            {
              kind: "text",
              name: "min_term",
              label: "Shortest term (months)",
              inputMode: "numeric",
            },
            {
              kind: "text",
              name: "max_term",
              label: "Longest term (months)",
              inputMode: "numeric",
            },
            {
              kind: "text",
              name: "monthly_rate_pct",
              label: "Interest each month (%)",
              inputMode: "decimal",
            },
            {
              kind: "select",
              name: "interest_method",
              label: "How the lender charges interest",
              options: [
                { value: "flat", label: "Flat: on the full amount every month" },
                { value: "reducing", label: "On what's still owed (reducing balance)" },
              ],
            },
            {
              kind: "text",
              name: "upfront_fee_pct",
              label: "Upfront fee (%)",
              inputMode: "decimal",
            },
            {
              kind: "heading",
              label: "For a plan or credit builder",
              hint: "Leave empty for a loan. The total is worked out for you.",
            },
            {
              kind: "text",
              name: "amount",
              label: "Price, or amount held for a credit builder (₦)",
              inputMode: "numeric",
            },
            { kind: "text", name: "deposit", label: "Deposit (₦)", inputMode: "numeric" },
            { kind: "text", name: "monthly", label: "Monthly payment (₦)", inputMode: "numeric" },
            { kind: "text", name: "term_months", label: "Number of months", inputMode: "numeric" },
            {
              kind: "text",
              name: "fee_amount",
              label: "Credit builder fee (₦), if any",
              inputMode: "numeric",
            },
            {
              kind: "check",
              name: "reports_to_crc",
              label: "Reports every payment to CRC (the partner confirmed it)",
            },
            {
              kind: "heading",
              label: "Who it suits",
              hint: "Leave a box empty if the lender has no such rule.",
            },
            {
              kind: "text",
              name: "rule_minOnTimeMonths",
              label: "Months of on-time payments they look for",
              inputMode: "numeric",
            },
            {
              kind: "text",
              name: "rule_maxLate12m",
              label: "Most late payments in 12 months they accept",
              inputMode: "numeric",
            },
            {
              kind: "text",
              name: "rule_minScore",
              label: "Lowest score they usually accept (300–850)",
              inputMode: "numeric",
            },
            { kind: "check", name: "rule_noUnpaidAccounts", label: "No accounts left unpaid" },
            { kind: "check", name: "ask_income", label: "They ask about income themselves" },
            {
              kind: "check",
              name: "ask_employment",
              label: "They ask about the person's job themselves",
            },
            { kind: "check", name: "ask_address", label: "They check the address themselves" },
            {
              kind: "heading",
              label: "The lender's own check",
              hint: (await getFeatures()).preapproval
                ? "Only if the lender offers a quick check of whether they'd likely accept someone."
                : "Lender checks are switched off, so people don't see this yet. Fill it in now if the lender offers one; it shows once Lender checks is switched on in Team admin → Switches.",
            },
            { kind: "check", name: "preapproval", label: "The lender offers its own check" },
            {
              kind: "check",
              name: "preapproval_needs_id",
              label: "Their check needs the person's BVN or NIN (typed in, not kept)",
            },
            {
              kind: "select",
              name: "check_shows_on_report",
              label: "Does their check show on the person's credit report?",
              options: [
                { value: "unknown", label: "We don't know yet" },
                { value: "no", label: "No (the lender confirmed)" },
                { value: "yes", label: "Yes, as a search" },
              ],
            },
            { kind: "heading", label: "Applying" },
            {
              kind: "text",
              name: "apply_url",
              label: "Apply link",
              hint: "The partner's page, starting https://. Put {ref} where Cashara's reference goes.",
            },
            { kind: "check", name: "active", label: "Show this product" },
          ]}
        />
      </main>
    </>
  );
}
