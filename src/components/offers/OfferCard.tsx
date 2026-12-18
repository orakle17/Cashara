import Link from "next/link";
import { ExampleBadge } from "@/components/ExampleBadge";
import { avatarTint } from "@/components/report/tones";
import { checkLabel } from "@/domain/offers/preapproval";
import type { Offer } from "@/domain/offers/match";
import { termLabel } from "@/domain/offers/search";
import { initials } from "@/domain/report-view";
import { say } from "@/i18n";
import type { Messages } from "@/i18n/en";
import { formatNaira } from "@/lib/format";
import { FIT_STYLE } from "./fit";

/** One offer in the results: the total you'll pay leads (principle 5); the fit is an estimate. */
export function OfferCard({
  offer,
  detailsHref,
  applyHref,
  goalAction,
  m,
  words,
}: {
  m: Messages["offerCard"];
  words: Messages["offerWords"];
  offer: Offer;
  detailsHref: string;
  applyHref: string;
  /** Shown in place of Apply on a "Not yet" offer. */
  goalAction?: React.ReactNode;
}) {
  const { product, cost, fit } = offer;
  const partner = product.partner.name.replace(/\s*\(example\)$/, "");
  const style = FIT_STYLE[fit.label];
  // The lender's own answer, when there is one, decides whether to suggest working towards it.
  const notYet =
    offer.check && offer.check.outcome !== "not_available"
      ? offer.check.outcome === "unlikely"
      : fit.label === "not_yet";
  return (
    <article
      className="flex flex-col gap-3 rounded-[26px] bg-card p-4"
      aria-label={say(m.aria, { product: product.name, partner })}
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className={`flex size-11 shrink-0 items-center justify-center rounded-2xl text-sm font-extrabold ${avatarTint(partner)}`}
        >
          {initials(partner)}
        </span>
        <span className="flex grow flex-col">
          <span className="text-[17px] leading-tight font-extrabold">{product.name}</span>
          <span className="text-[13px] text-muted">{partner}</span>
        </span>
        {product.isExample && <ExampleBadge />}
      </div>

      {offer.check ? (
        <div className="flex flex-col gap-0.5">
          <span
            className={`inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1 text-[13px] font-extrabold ${
              offer.check.outcome === "likely"
                ? FIT_STYLE.likely.pill
                : offer.check.outcome === "unlikely"
                  ? FIT_STYLE.not_yet.pill
                  : FIT_STYLE.good_chance.pill
            }`}
          >
            {checkLabel(offer.check.outcome, partner, words.check).label}
          </span>
          {offer.check.isExample && <span className="text-xs text-muted">{m.exampleAnswer}</span>}
        </div>
      ) : null}
      {(!offer.check || offer.check.outcome === "not_available") && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-extrabold ${style.pill}`}
            >
              <span aria-hidden="true" className={`size-2 rounded-full ${style.dot}`} />
              {words.fit[fit.label]}
            </span>
            <span className="text-xs text-muted">{m.ourEstimate}</span>
          </div>
          {fit.reason && <p className="text-sm leading-snug text-[#3a3d47]">{fit.reason}.</p>}
        </>
      )}

      <div className="flex flex-col rounded-2xl bg-page p-3">
        <span className="text-xs font-semibold text-muted">{m.total}</span>
        <span className="text-2xl font-extrabold tracking-[-0.5px]">{formatNaira(cost.total)}</span>
        <span className="text-[13px] text-muted">
          {say(m.forAmount, { amount: formatNaira(cost.amount) })}
          {cost.costOfCredit > 0 ? say(m.moreThan, { amount: formatNaira(cost.costOfCredit) }) : ""}
        </span>
        <dl className="mt-2.5 grid grid-cols-3 gap-2 border-t border-divider pt-2.5">
          <div className="flex flex-col">
            <dt className="text-xs text-muted">{m.monthly}</dt>
            <dd className="text-sm font-extrabold">{formatNaira(cost.monthly)}</dd>
          </div>
          <div className="flex flex-col">
            <dt className="text-xs text-muted">{m.term}</dt>
            <dd className="text-sm font-extrabold">{termLabel(cost.termMonths)}</dd>
          </div>
          <div className="flex flex-col">
            <dt className="text-xs text-muted">{cost.deposit ? m.deposit : m.upfrontFee}</dt>
            <dd className="text-sm font-extrabold">
              {formatNaira(cost.deposit || cost.upfrontFee)}
            </dd>
          </div>
        </dl>
      </div>
      {offer.termNote && <p className="text-[13px] text-muted">{offer.termNote}</p>}
      {offer.leftEachMonth !== null && (
        <p
          className={`rounded-xl px-3 py-2 text-[13px] leading-snug ${offer.leftEachMonth < 0 ? "bg-peach text-[#5a2a10]" : "bg-sky text-[#1e3a5f]"}`}
        >
          {offer.leftEachMonth < 0
            ? say(m.overBudget, { amount: formatNaira(-offer.leftEachMonth) })
            : say(m.leaves, { amount: formatNaira(offer.leftEachMonth) })}
        </p>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        <Link
          href={detailsHref}
          prefetch={false}
          className="flex min-h-12 items-center justify-center rounded-full border-2 border-ink text-[15px] font-extrabold"
        >
          {m.details}
        </Link>
        {notYet && goalAction ? (
          goalAction
        ) : (
          <Link
            href={applyHref}
            prefetch={false}
            className="flex min-h-12 items-center justify-center gap-1.5 rounded-full bg-brand text-[15px] font-extrabold text-ink"
          >
            {m.apply} <span aria-hidden="true">↗</span>
          </Link>
        )}
      </div>
    </article>
  );
}
