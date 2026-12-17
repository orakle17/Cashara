import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Illustration } from "@/components/Illustration";
import { handoffText } from "@/domain/offers/handoff";
import {
  CATEGORY_SEARCH,
  OFFER_CATEGORIES,
  termLabel,
  type OfferCategory,
} from "@/domain/offers/search";
import { formatDate, formatNaira } from "@/lib/format";
import type { Application, RecentSearch } from "@/server/offers";

const TILE: Record<OfferCategory, string> = {
  loans_rent: "bg-mint",
  phones_laptops: "bg-lilac",
  solar_power: "bg-lemon",
  cars: "bg-sky",
  homes: "bg-peach",
  business: "bg-mint-light",
};

const STATUS_DOT: Record<Application["status"], string> = {
  sent: "bg-status-near",
  approved: "bg-status-good",
  declined: "bg-muted",
  funded: "bg-status-good",
  withdrawn: "bg-muted",
};

/** The Offers tab: categories, recent searches, applications. Shared by people and examples. */
export function OffersHome({
  base,
  recent,
  applications,
  brokerLine,
  problem,
  note,
}: {
  base: string;
  recent: RecentSearch[];
  applications: Application[];
  brokerLine: string;
  problem?: string;
  note?: React.ReactNode;
}) {
  return (
    <main className="pb-32">
      <section className="relative min-h-[250px] overflow-hidden bg-peach px-5 pt-7 pb-16">
        <div className="absolute top-3 right-2">
          <Illustration name="offers-gift" alt="A smiling woman opening a wrapped gift" priority />
        </div>
        <h1 className="relative text-4xl leading-[1.1] font-extrabold tracking-[-1.2px]">Offers</h1>
        <p className="relative mt-2 max-w-[190px] text-base leading-snug font-semibold text-[#5a2a10]">
          Compare offers from licensed partners
        </p>
      </section>

      <div className="relative mx-4 -mt-11 flex flex-col gap-4">
        {problem && (
          <p
            role="alert"
            className="rounded-[18px] bg-peach px-4 py-3 text-[15px] leading-snug font-semibold text-[#5a2a10]"
          >
            {problem}
          </p>
        )}
        <section
          aria-labelledby="looking-for"
          className="flex flex-col gap-3 rounded-[28px] bg-card p-4"
        >
          <h2 id="looking-for" className="text-[17px] font-extrabold">
            What are you looking for?
          </h2>
          <div className="grid grid-cols-2 gap-2.5">
            {OFFER_CATEGORIES.map((c) => (
              <Link
                key={c}
                href={`${base}/${c}`}
                prefetch={false}
                className={`flex min-h-20 items-end rounded-[20px] p-3.5 text-[15px] leading-tight font-extrabold ${TILE[c]}`}
              >
                {CATEGORY_SEARCH[c].label}
              </Link>
            ))}
          </div>
        </section>
        <p className="px-1 text-center text-[13px] leading-relaxed text-muted">{brokerLine}</p>

        {recent.length > 0 && (
          <section aria-labelledby="recent" className="flex flex-col rounded-3xl bg-card px-4 py-2">
            <h2 id="recent" className="pt-1 pb-1 text-[17px] font-extrabold">
              Your recent searches
            </h2>
            {recent.map((r, i) => {
              const config = CATEGORY_SEARCH[r.category];
              const qs = new URLSearchParams({
                purpose: r.purpose,
                ...(r.amount ? { amount: String(r.amount) } : {}),
                ...(r.termMonths ? { term: String(r.termMonths) } : {}),
              });
              return (
                <Link
                  key={r.id}
                  href={`${base}/${r.category}?${qs.toString()}`}
                  prefetch={false}
                  className={`flex min-h-14 items-center gap-3 py-2.5 ${i < recent.length - 1 ? "border-b border-divider" : ""}`}
                >
                  <span className="flex grow flex-col">
                    <span className="text-[15px] font-extrabold">{config.label}</span>
                    <span className="text-[13px] text-muted">
                      {config.purposes.find((p) => p.value === r.purpose)?.label}
                      {r.amount ? ` · ${formatNaira(r.amount)}` : ""}
                      {r.termMonths ? ` · ${termLabel(r.termMonths)}` : ""}
                    </span>
                  </span>
                  <Icon name="chevron" size={18} strokeWidth={2.4} />
                </Link>
              );
            })}
          </section>
        )}

        <section
          aria-labelledby="applications"
          className="flex flex-col gap-2 rounded-3xl bg-card px-4 py-3"
        >
          <h2 id="applications" className="text-[17px] font-extrabold">
            Your applications
          </h2>
          {applications.length === 0 ? (
            <p className="text-sm leading-relaxed text-muted">
              When you go to a lender&apos;s website to apply, you&apos;ll see here what they tell
              us about it.
            </p>
          ) : (
            <ul className="flex flex-col">
              {applications.map((a, i) => {
                const partner = a.partner.replace(/\s*\(example\)$/, "");
                const t = handoffText(a.status, partner);
                return (
                  <li
                    key={a.id}
                    className={`flex flex-col gap-0.5 py-2.5 ${i < applications.length - 1 ? "border-b border-divider" : ""}`}
                  >
                    <span className="text-[15px] font-extrabold">
                      {a.product} · {partner}
                    </span>
                    <span className="flex items-center gap-1.5 text-[13px] font-extrabold">
                      <span
                        aria-hidden="true"
                        className={`size-2 rounded-full ${STATUS_DOT[a.status]}`}
                      />
                      {t.label}
                    </span>
                    <span className="text-[13px] leading-snug text-muted">{t.explain}</span>
                    <span className="text-xs text-muted">
                      {formatDate(a.wentAt)}
                      {a.amount ? ` · ${formatNaira(a.amount)}` : ""} · Reference {a.reference}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="flex flex-col gap-1.5 rounded-3xl bg-mint-light p-4">
          <h2 className="text-[17px] font-extrabold">Ways to get more offers</h2>
          <p className="text-sm leading-relaxed">
            Lenders look at your report. Each tip you finish can open up more offers, at a lower
            cost.
          </p>
          <Link
            href={base.replace(/\/offers$/, "/tips")}
            prefetch={false}
            className="flex min-h-11 items-center self-start text-sm font-extrabold text-brand-text"
          >
            See your tips →
          </Link>
        </section>
        {note}
      </div>
    </main>
  );
}
