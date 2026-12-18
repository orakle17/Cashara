import Link from "next/link";
import { say } from "@/i18n";
import { en } from "@/i18n/en";
import { getMessages } from "@/server/i18n";
import { DRAFT_LABEL } from "@/content/legal";
import type { OfferCost } from "@/domain/offers/cost";
import { termLabel } from "@/domain/offers/search";
import { formatNaira } from "@/lib/format";

/** "You're leaving Cashara": what happens next, and the one-tap consent naming the partner. */
export async function LeaveView({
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
  const all = await getMessages();
  const m = all.offerPages;
  return (
    <main className="flex min-h-dvh flex-col gap-4 px-5 pt-10 pb-10">
      <h1 className="text-[30px] leading-[1.1] font-extrabold tracking-[-1px]">{m.leaveTitle}</h1>
      <p className="text-base leading-relaxed text-muted">
        {say(m.leaveIntro, { partner, product })}
      </p>
      <section className="flex flex-col gap-0.5 rounded-3xl bg-card p-4">
        <span className="text-xs font-semibold text-muted">{m.leaveTotal}</span>
        <span className="text-2xl font-extrabold">{formatNaira(cost.total)}</span>
        <span className="text-[13px] text-muted">
          {say(m.leaveMonthly, {
            monthly: formatNaira(cost.monthly),
            term: termLabel(cost.termMonths),
          })}
        </span>
      </section>
      <ul className="flex flex-col gap-2 text-[15px] leading-relaxed">
        <li>
          <strong>{m.leaveDecides}</strong> {m.leaveCheckTerms}
        </li>
        <li>{m.leavePaid}</li>
        <li>{say(m.leaveShared, { partner })}</li>
      </ul>
      <section className="flex flex-col gap-1.5 rounded-[22px] bg-violet-light p-4">
        <p className="text-sm leading-relaxed">{consentText}</p>
        <p className="text-xs font-semibold text-muted">{DRAFT_LABEL}</p>
        {all.language.consentNote !== en.language.consentNote && (
          <p className="text-[13px] text-muted">{all.language.consentNote}</p>
        )}
      </section>
      <div className="grow" />
      {children}
      <p className="text-center text-[13px] text-muted">{m.agreeContinue}</p>
      <Link
        href={back}
        className="flex min-h-11 items-center justify-center text-sm font-extrabold text-muted-strong"
      >
        {m.stay}
      </Link>
    </main>
  );
}
