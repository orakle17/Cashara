import Link from "next/link";
import { ExampleBadge } from "@/components/ExampleBadge";
import { Icon } from "@/components/Icon";
import type { Fit } from "@/domain/offers/eligibility";
import type { OfferProduct } from "@/domain/offers/match";
import type { OfferCost } from "@/domain/offers/cost";
import { checkLabel, type CheckOutcome } from "@/domain/offers/preapproval";
import { termLabel } from "@/domain/offers/search";
import { say } from "@/i18n";
import { formatDate, formatNaira } from "@/lib/format";
import { getMessages } from "@/server/i18n";
import { FIT_STYLE } from "./fit";

/** "More details": the full cost, the partner, and each rule in plain words. */
export async function ProductView({
  product,
  cost,
  fit,
  back,
  applyHref,
  brokerLine,
  check = null,
  checkHref = null,
}: {
  product: OfferProduct;
  cost: OfferCost;
  fit: Fit;
  back: string;
  applyHref: string | null;
  brokerLine: string;
  /** The lender's own answer from the last 30 days, if any. */
  check?: { outcome: CheckOutcome; checkedAt: string; isExample: boolean } | null;
  /** Where to ask the lender for its own check, when it offers one. */
  checkHref?: string | null;
}) {
  const all = await getMessages();
  const m = all.offerPages;
  const r = m.rows;
  const words = all.offerWords;
  const partner = product.partner.name.replace(/\s*\(example\)$/, "");
  const notYet =
    check && check.outcome !== "not_available"
      ? check.outcome === "unlikely"
      : fit.label === "not_yet";
  const total: [string, string] = [r.total, formatNaira(cost.total)];
  const rows: Array<[string, string]> =
    product.pricing.kind === "builder"
      ? [
          [r.held, formatNaira(cost.amount)],
          [r.monthly, formatNaira(cost.monthly)],
          [r.term, termLabel(cost.termMonths)],
          ...(cost.upfrontFee ? [[r.fee, formatNaira(cost.upfrontFee)] as [string, string]] : []),
          total,
          [r.back, formatNaira(cost.returned ?? 0)],
          [r.cost, formatNaira(cost.costOfCredit)],
        ]
      : [
          [product.pricing.kind === "plan" ? r.price : r.borrow, formatNaira(cost.amount)],
          ...(cost.deposit ? [[r.deposit, formatNaira(cost.deposit)] as [string, string]] : []),
          ...(cost.upfrontFee
            ? [[r.upfront, formatNaira(cost.upfrontFee)] as [string, string]]
            : []),
          [r.monthly, formatNaira(cost.monthly)],
          [r.term, termLabel(cost.termMonths)],
          ...(product.pricing.kind === "loan"
            ? [
                [
                  r.interest,
                  say(product.pricing.interestMethod === "reducing" ? m.reducing : m.flat, {
                    rate: product.pricing.monthlyRatePct,
                  }),
                ] as [string, string],
              ]
            : []),
          total,
        ];
  return (
    <main className="flex flex-col gap-4 px-5 pt-3 pb-12">
      <Link
        href={back}
        aria-label={m.backToResults}
        className="-ml-2 flex size-11 items-center justify-center rounded-full"
      >
        <Icon name="back" size={22} />
      </Link>
      <div className="flex flex-col gap-1">
        {product.isExample && (
          <span className="self-start">
            <ExampleBadge />
          </span>
        )}
        <h1 className="text-[30px] leading-[1.1] font-extrabold tracking-[-1px]">{product.name}</h1>
        <p className="text-sm text-muted">{partner}</p>
        {product.description && <p className="text-base leading-relaxed">{product.description}</p>}
      </div>

      <section className="flex flex-col gap-1 rounded-3xl bg-card p-4">
        <h2 className="text-[17px] font-extrabold">{m.costs}</h2>
        <dl className="flex flex-col">
          {rows.map(([k, v], i) => (
            <div
              key={k}
              className={`flex items-baseline justify-between gap-3 py-2 ${i < rows.length - 1 ? "border-b border-divider" : ""}`}
            >
              <dt className={`text-sm ${k === r.total ? "font-extrabold" : "text-muted"}`}>{k}</dt>
              <dd
                className={`text-right ${k === r.total ? "text-xl font-extrabold" : "text-sm font-extrabold"}`}
              >
                {v}
              </dd>
            </div>
          ))}
        </dl>
        {product.reportsToCrc && (
          <p className="text-[13px] font-semibold text-brand-text">
            {say(m.reportsToCrc, { partner })}
          </p>
        )}
        <p className="text-[13px] text-muted">{m.confirmTerms}</p>
        {product.pricing.kind !== "builder" && (
          <Link
            href={`/guides/loan-calculator${product.pricing.kind === "plan" ? "?mode=plan" : ""}`}
            prefetch={false}
            className="flex min-h-11 items-center self-start text-sm font-extrabold text-brand-text"
          >
            {m.calculatorLink}
          </Link>
        )}
      </section>

      {check && (
        <section
          className={`flex flex-col gap-1.5 rounded-3xl p-4 ${check.outcome === "likely" ? "bg-mint-light" : check.outcome === "unlikely" ? "bg-peach" : "bg-lemon"}`}
        >
          <h2 className="text-[17px] font-extrabold">
            {checkLabel(check.outcome, partner, words.check).label}
          </h2>
          <p className="text-sm leading-relaxed">
            {checkLabel(check.outcome, partner, words.check).explain}
          </p>
          <p className="text-xs text-muted">
            {say(m.checked, { date: formatDate(check.checkedAt) })}
            {check.isExample ? m.exampleAnswer : ""}
          </p>
        </section>
      )}
      {checkHref && !check && (
        <Link
          href={checkHref}
          prefetch={false}
          className="flex flex-col gap-0.5 rounded-3xl bg-lilac p-4"
        >
          <span className="text-[17px] font-extrabold">{say(m.checkWith, { partner })}</span>
          <span className="text-sm leading-snug text-[#3a2a8c]">
            {say(m.checkWithText, { partner })}
          </span>
        </Link>
      )}

      <section className="flex flex-col gap-2 rounded-3xl bg-card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-[17px] font-extrabold">
            {check && check.outcome !== "not_available" ? m.ourEstimate : m.howYouFit}
          </h2>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-extrabold ${FIT_STYLE[fit.label].pill}`}
          >
            <span
              aria-hidden="true"
              className={`size-2 rounded-full ${FIT_STYLE[fit.label].dot}`}
            />
            {words.fit[fit.label]}
          </span>
        </div>
        {fit.checks.length === 0 ? (
          <p className="text-sm text-muted">{m.noRules}</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {fit.checks.map((c) => (
              <li key={c.text} className="flex items-start gap-2 text-sm leading-snug">
                <span
                  aria-hidden="true"
                  className={`mt-0.5 font-extrabold ${c.met ? "text-brand-text" : "text-[#a13b00]"}`}
                >
                  {c.met ? "✓" : "✗"}
                </span>
                <span>
                  <span className="sr-only">{c.met ? m.met : m.notMet}</span>
                  {c.text}
                </span>
              </li>
            ))}
          </ul>
        )}
        {fit.lenderAsks.map((a) => (
          <p key={a} className="text-sm text-muted">
            {a}
          </p>
        ))}
        <p className="rounded-2xl bg-page p-3 text-sm font-semibold">{m.estimateNote}</p>
      </section>

      <section className="flex flex-col gap-1 rounded-3xl bg-card p-4">
        <h2 className="text-[17px] font-extrabold">{say(m.about, { partner })}</h2>
        <p className="text-sm">
          {product.partner.regulator
            ? say(m.licensedBy, { regulator: product.partner.regulator })
            : m.licence}
          {product.partner.licenceNumber
            ? say(m.licenceNumber, { number: product.partner.licenceNumber })
            : ""}
          .
        </p>
      </section>

      <p className="text-center text-[13px] leading-relaxed text-muted">{brokerLine}</p>
      {applyHref && !notYet && (
        <Link
          href={applyHref}
          prefetch={false}
          className="flex min-h-[58px] w-full items-center justify-center gap-2 rounded-full bg-brand text-[17px] font-extrabold text-ink"
        >
          {say(m.applyOn, { partner })} <span aria-hidden="true">↗</span>
        </Link>
      )}
      {notYet && <p className="text-center text-sm text-muted">{m.unlikelyYet}</p>}
      {applyHref && notYet && (
        <Link
          href={applyHref}
          prefetch={false}
          className="flex min-h-12 w-full items-center justify-center rounded-full border-2 border-ink text-[15px] font-extrabold"
        >
          {say(m.applyAnyway, { partner })}
        </Link>
      )}
    </main>
  );
}
