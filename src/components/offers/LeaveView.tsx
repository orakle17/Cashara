import Link from "next/link";
import { DRAFT_LABEL } from "@/content/legal";
import type { OfferCost } from "@/domain/offers/cost";
import { termLabel } from "@/domain/offers/search";
import { formatNaira } from "@/lib/format";

/** "You're leaving Cashara": what happens next, and the one-tap consent naming the partner. */
export function LeaveView({
  partner,
  product,
  cost,
  consentText,
  back,
  children,
}: {
  partner: string;
  product: string;
  cost: OfferCost;
  consentText: string;
  back: string;
  /** The Continue button (a form for people, a link on the examples). */
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-dvh flex-col gap-4 px-5 pt-10 pb-10">
      <h1 className="text-[30px] leading-[1.1] font-extrabold tracking-[-1px]">
        You&apos;re leaving Cashara
      </h1>
      <p className="text-base leading-relaxed text-muted">
        You&apos;re going to {partner}&apos;s website to apply for their {product}. You&apos;ll fill
        in their application there.
      </p>
      <section className="flex flex-col gap-0.5 rounded-3xl bg-card p-4">
        <span className="text-xs font-semibold text-muted">Total you&apos;ll pay, by our sums</span>
        <span className="text-2xl font-extrabold">{formatNaira(cost.total)}</span>
        <span className="text-[13px] text-muted">
          {formatNaira(cost.monthly)} a month for {termLabel(cost.termMonths)}
        </span>
      </section>
      <ul className="flex flex-col gap-2 text-[15px] leading-relaxed">
        <li>
          <strong>The lender makes the final decision.</strong> Check their terms before you agree.
        </li>
        <li>Cashara may be paid if you take this offer.</li>
        <li>
          We give {partner} only a reference number, so they can tell us what happens. Your name,
          phone and report stay with Cashara.
        </li>
      </ul>
      <section className="flex flex-col gap-1.5 rounded-[22px] bg-violet-light p-4">
        <p className="text-sm leading-relaxed">{consentText}</p>
        <p className="text-xs font-semibold text-muted">{DRAFT_LABEL}</p>
      </section>
      <div className="grow" />
      {children}
      <p className="text-center text-[13px] text-muted">
        Tapping Continue means you agree to the words above.
      </p>
      <Link
        href={back}
        className="flex min-h-11 items-center justify-center text-sm font-extrabold text-muted-strong"
      >
        Stay on Cashara
      </Link>
    </main>
  );
}
