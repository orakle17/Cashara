import Link from "next/link";
import { ExampleBadge } from "@/components/ExampleBadge";
import { Illustration } from "@/components/Illustration";
import { FIT_STYLE } from "@/components/offers/fit";
import { HOW_IT_WORKS, type BuildHeading, type BuildProgress } from "@/domain/build/build";
import type { OfferCost } from "@/domain/offers/cost";
import { FIT_TEXT, type Fit } from "@/domain/offers/eligibility";
import type { OfferProduct } from "@/domain/offers/match";
import { termLabel } from "@/domain/offers/search";
import { formatNaira } from "@/lib/format";

export interface BuildOffer {
  product: OfferProduct;
  cost: OfferCost;
  fit: Fit;
}

/** The Build tab: start or grow a credit record. Shared by people and the examples. */
export function BuildView({
  heading,
  progress,
  builder,
  starters,
  offersBase,
  waitlist,
  note,
}: {
  heading: BuildHeading;
  progress: BuildProgress;
  /** A partner's credit builder, when one is live (or an example on test builds). */
  builder: BuildOffer | null;
  /** Offers whose partner confirmed they report to CRC every month. */
  starters: BuildOffer[];
  /** Where offer details live: "/offers" or "/examples/amaka/offers". */
  offersBase: string;
  /** "Tell me when it's ready": a form for people, left out on the examples. */
  waitlist: React.ReactNode;
  note?: React.ReactNode;
}) {
  const partner = (o: BuildOffer) => o.product.partner.name.replace(/\s*\(example\)$/, "");
  return (
    <main className="pb-32">
      <section className="relative min-h-[250px] overflow-hidden bg-lilac px-5 pt-7 pb-16">
        <div className="absolute top-3 right-2">
          <Illustration
            name="build-jar"
            alt="A man dropping coins into a jar with a plant growing from it"
            priority
          />
        </div>
        <h1 className="relative max-w-[210px] text-4xl leading-[1.1] font-extrabold tracking-[-1.2px]">
          {heading.title}
        </h1>
      </section>

      <div className="relative mx-4 -mt-11 flex flex-col gap-4">
        <section className="flex flex-col gap-2 rounded-[28px] bg-card p-4">
          <p className="text-sm leading-relaxed text-muted">{heading.intro}</p>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold">{progress.months}</span>
            <span className="text-sm font-semibold text-muted">
              {progress.months === 1 ? "month" : "months"} of on-time payments in the last year
            </span>
          </div>
          {progress.towardsGoal && (
            <>
              <div
                role="img"
                aria-label={`${Math.min(progress.months, progress.towardsGoal.need)} of ${progress.towardsGoal.need} months`}
                className="h-2 overflow-hidden rounded-full bg-track"
              >
                <div
                  className="h-full rounded-full bg-brand"
                  style={{
                    width: `${Math.min(100, (progress.months / progress.towardsGoal.need) * 100)}%`,
                  }}
                />
              </div>
              <p className="text-[13px] text-muted">
                {Math.min(progress.months, progress.towardsGoal.need)} of{" "}
                {progress.towardsGoal.need} months that lenders usually look for, for{" "}
                {progress.towardsGoal.goal}.
              </p>
            </>
          )}
        </section>

        <section aria-labelledby="how" className="flex flex-col gap-2.5">
          <h2 id="how" className="px-1 text-xl font-extrabold tracking-[-0.3px]">
            How a credit builder works
          </h2>
          <ol className="rounded-3xl bg-card px-4 py-1">
            {HOW_IT_WORKS.map(([title, text], i) => (
              <li
                key={title}
                className={`flex items-start gap-3 py-3 ${i < HOW_IT_WORKS.length - 1 ? "border-b border-divider" : ""}`}
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-violet text-sm font-extrabold text-white">
                  {i + 1}
                </span>
                <span className="flex flex-col">
                  <span className="text-[15px] font-extrabold">{title}</span>
                  <span className="text-[13px] leading-snug text-muted">{text}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        {builder ? (
          <section
            aria-labelledby="builder"
            className="flex flex-col gap-3 rounded-[26px] bg-card p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="flex flex-col">
                <h2 id="builder" className="text-[17px] font-extrabold">
                  {builder.product.name}
                </h2>
                <span className="text-[13px] text-muted">{partner(builder)}</span>
              </span>
              {builder.product.isExample && <ExampleBadge />}
            </div>
            {builder.product.description && (
              <p className="text-sm leading-relaxed">{builder.product.description}</p>
            )}
            <dl className="grid grid-cols-2 gap-2 rounded-2xl bg-page p-3">
              {(
                [
                  ["Monthly", formatNaira(builder.cost.monthly)],
                  ["For", termLabel(builder.cost.termMonths)],
                  ["Total you'll pay", formatNaira(builder.cost.total)],
                  ["You get back", formatNaira(builder.cost.returned ?? 0)],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="flex flex-col">
                  <dt className="text-xs text-muted">{k}</dt>
                  <dd className="text-[15px] font-extrabold">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="rounded-xl bg-mint-light px-3 py-2 text-sm font-semibold">
              Costs you {formatNaira(builder.cost.costOfCredit)} to build{" "}
              {termLabel(builder.cost.termMonths)} of on-time payments. Reported to CRC every month.
            </p>
            <p className="text-[13px] leading-relaxed text-muted">
              {partner(builder)} is licensed by the{" "}
              {builder.product.partner.regulator ?? "[regulator]"}. Cashara may be paid if you take
              this. The lender makes the final decision.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href={`${offersBase}/product/${builder.product.id}`}
                prefetch={false}
                className="flex min-h-12 items-center justify-center rounded-full border-2 border-ink text-[15px] font-extrabold"
              >
                More details
              </Link>
              <Link
                href={`${offersBase}/product/${builder.product.id}/leave`}
                prefetch={false}
                className="flex min-h-12 items-center justify-center gap-1.5 rounded-full bg-brand text-[15px] font-extrabold text-ink"
              >
                Sign up <span aria-hidden="true">↗</span>
              </Link>
            </div>
          </section>
        ) : (
          <section className="flex flex-col gap-2 rounded-[26px] bg-card p-4">
            <h2 className="text-[17px] font-extrabold">Credit builder: coming soon</h2>
            <p className="text-sm leading-relaxed text-muted">
              We&apos;re talking to licensed lenders about a credit builder that reports to CRC.
              We&apos;ll tell you as soon as one is ready.
            </p>
            {waitlist}
          </section>
        )}

        <section aria-labelledby="starters" className="flex flex-col gap-2.5">
          <h2 id="starters" className="px-1 text-xl font-extrabold tracking-[-0.3px]">
            Other ways to start your record now
          </h2>
          {starters.length === 0 ? (
            <p className="rounded-3xl bg-card p-4 text-sm leading-relaxed text-muted">
              None yet. We only show offers whose lender has confirmed they report every payment to
              CRC.
            </p>
          ) : (
            starters.map((o) => (
              <Link
                key={o.product.id}
                href={`${offersBase}/product/${o.product.id}`}
                prefetch={false}
                className="flex flex-col gap-1.5 rounded-3xl bg-card p-4"
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[16px] font-extrabold">{o.product.name}</span>
                  {o.product.isExample && <ExampleBadge />}
                </span>
                <span className="text-[13px] text-muted">
                  {partner(o)} · reports to CRC every month
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${FIT_STYLE[o.fit.label].pill}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`size-2 rounded-full ${FIT_STYLE[o.fit.label].dot}`}
                    />
                    {FIT_TEXT[o.fit.label]}
                  </span>
                  <span className="text-sm font-extrabold">Total {formatNaira(o.cost.total)}</span>
                  <span className="text-[13px] text-muted">
                    {formatNaira(o.cost.monthly)} a month for {termLabel(o.cost.termMonths)}
                  </span>
                </span>
              </Link>
            ))
          )}
        </section>

        <p className="px-1 text-[13px] leading-relaxed text-muted">
          Building a record takes time: lenders usually look at the last 6 to 12 months. No product
          can promise a score.
        </p>
        {note}
      </div>
    </main>
  );
}
