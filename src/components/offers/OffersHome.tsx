import Image from "next/image";
import Link from "next/link";
import { ExampleBadge } from "@/components/ExampleBadge";
import { Icon } from "@/components/Icon";
import { Illustration } from "@/components/Illustration";
import { handoffText } from "@/domain/offers/handoff";
import type { GoalPreview } from "@/domain/offers/match";
import {
  CATEGORY_SEARCH,
  OFFER_CATEGORIES,
  termLabel,
  type OfferCategory,
} from "@/domain/offers/search";
import { formatDate, formatNaira } from "@/lib/format";
import type { Application, RecentSearch } from "@/server/offers";
import { CATEGORY_LOOK } from "./categories";

const STATUS_DOT: Record<Application["status"], string> = {
  sent: "bg-status-near",
  approved: "bg-status-good",
  declined: "bg-muted",
  funded: "bg-status-good",
  withdrawn: "bg-muted",
};

/** The Offers tab: categories, recent searches, applications. Shared by people and examples. */
export interface LatestOffer {
  id: string;
  name: string;
  description: string | null;
  category: OfferCategory;
  isExample: boolean;
}

export function OffersHome({
  base,
  recent,
  applications,
  goal,
  goalHref,
  more,
  latest,
  problem,
  note,
}: {
  base: string;
  recent: RecentSearch[];
  applications: Application[];
  /** The person's goal and its offers, or null to ask them to choose one. */
  goal: GoalPreview | null;
  goalHref: string | null;
  more: {
    tipsLeft: number;
    recordsToCheck: number;
    hrefs: { tips: string; disputes: string; build: string };
  };
  latest: LatestOffer[];
  problem?: string;
  note?: React.ReactNode;
}) {
  return (
    <main className="pb-32">
      <section className="relative min-h-[250px] overflow-hidden bg-peach px-5 pt-7 pb-16">
        <div className="absolute top-3 right-2">
          <Illustration name="offers-gift" alt="A smiling woman opening a wrapped gift" priority />
        </div>
        <h1 className="relative text-4xl leading-[1.1] font-extrabold tracking-[-1.2px]">
          Your offers
        </h1>
        <p className="relative mt-2 max-w-[190px] text-base leading-snug font-semibold text-[#5a2a10]">
          Matched to your credit record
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
        <GoalCard goal={goal} base={base} goalHref={goalHref} />

        <section aria-labelledby="categories" className="flex flex-col gap-2.5">
          <h2 id="categories" className="px-1 text-xl font-extrabold tracking-[-0.3px]">
            Compare by category
          </h2>
          <ul className="-mx-4 flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4 pb-1">
            {OFFER_CATEGORIES.map((c) => (
              <li key={c} className="shrink-0 snap-start">
                <Link
                  href={`${base}/${c}`}
                  prefetch={false}
                  className="flex w-[104px] flex-col gap-1.5"
                >
                  <span
                    className={`flex h-[72px] items-center justify-center rounded-[20px] ${CATEGORY_LOOK[c].tint}`}
                  >
                    <Icon name={CATEGORY_LOOK[c].icon} size={30} strokeWidth={1.9} />
                  </span>
                  <span className="text-center text-[13px] leading-tight font-extrabold">
                    {CATEGORY_SEARCH[c].label}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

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

        <section aria-labelledby="more" className="flex flex-col gap-2.5">
          <h2 id="more" className="px-1 text-xl font-extrabold tracking-[-0.3px]">
            Get more offers
          </h2>
          <MoreCard
            href={more.hrefs.tips}
            title="Finish your tips"
            text={
              more.tipsLeft > 0
                ? `${more.tipsLeft} ${more.tipsLeft === 1 ? "step" : "steps"} that lenders look at`
                : "Keep paying on time: it keeps your record strong"
            }
            picture="tips-climb"
            alt="A woman climbing steps towards a flag"
            tint="bg-mint"
          />
          {more.recordsToCheck > 0 && (
            <MoreCard
              href={more.hrefs.disputes}
              title="Fix a record that isn't yours"
              text="A wrong record can hold your offers back"
              picture="disputes-check"
              alt="A woman checking a document"
              tint="bg-violet-light"
            />
          )}
          <MoreCard
            href={more.hrefs.build}
            title="Build a longer record"
            text="A credit builder adds on-time payments"
            picture="build-jar"
            alt="A man dropping coins into a jar"
            tint="bg-lilac"
          />
        </section>

        {latest.length > 0 && (
          <section aria-labelledby="latest" className="flex flex-col gap-2.5">
            <h2 id="latest" className="px-1 text-xl font-extrabold tracking-[-0.3px]">
              Latest from partners
            </h2>
            {latest.map((o) => (
              <Link
                key={o.id}
                href={`${base}/${o.category}`}
                prefetch={false}
                className="flex items-center gap-3 rounded-3xl bg-card p-4"
              >
                <span className="flex grow flex-col gap-1">
                  <span className="flex flex-wrap gap-1.5">
                    {o.isExample && <ExampleBadge />}
                    <span className="rounded-lg bg-page px-2.5 py-1 text-xs font-extrabold">
                      {CATEGORY_SEARCH[o.category].label}
                    </span>
                  </span>
                  <span className="text-[16px] leading-tight font-extrabold">{o.name}</span>
                  {o.description && (
                    <span className="text-[13px] leading-snug text-muted">{o.description}</span>
                  )}
                </span>
                <span
                  aria-hidden="true"
                  className={`flex size-14 shrink-0 items-center justify-center rounded-full ${CATEGORY_LOOK[o.category].tint}`}
                >
                  <Icon name={CATEGORY_LOOK[o.category].icon} size={24} strokeWidth={1.9} />
                </span>
              </Link>
            ))}
          </section>
        )}

        <p className="px-1 text-[13px] leading-relaxed text-muted">
          <strong className="text-ink">Cashara isn&apos;t a lender.</strong> We may be paid by
          partners if you take an offer. We sort offers by how well they fit your record and by what
          they cost in total. The lender always makes the final decision.
        </p>
        {note}
      </div>
    </main>
  );
}

function GoalCard({
  goal,
  base,
  goalHref,
}: {
  goal: GoalPreview | null;
  base: string;
  goalHref: string | null;
}) {
  if (!goal) {
    return (
      <section className="flex flex-col gap-2 rounded-[28px] bg-card p-4">
        <h2 className="text-[17px] font-extrabold">Your goal</h2>
        <p className="text-sm leading-relaxed text-muted">
          Choose what you&apos;re working towards, and we&apos;ll show the offers for it here.
        </p>
        {goalHref && (
          <Link
            href={goalHref}
            prefetch={false}
            className="flex min-h-11 items-center self-start text-sm font-extrabold text-brand-text"
          >
            Choose a goal →
          </Link>
        )}
      </section>
    );
  }
  const config = CATEGORY_SEARCH[goal.category];
  const qs = new URLSearchParams({
    amount: String(goal.amount),
    ...(goal.termMonths ? { term: String(goal.termMonths) } : {}),
  });
  return (
    <section aria-labelledby="your-goal" className="flex flex-col gap-2 rounded-[28px] bg-card p-4">
      <h2 id="your-goal" className="text-[17px] font-extrabold">
        Your goal
      </h2>
      <Link
        href={`${base}/${goal.category}?${qs.toString()}`}
        prefetch={false}
        className="flex items-center gap-3"
      >
        <span className="flex grow flex-col gap-1">
          <span className="self-start rounded-lg bg-page px-2.5 py-1 text-xs font-extrabold">
            {config.label}
          </span>
          <span className="text-[16px] font-extrabold">
            {goal.examples ? "Preview example offers" : "See your offers"}
          </span>
          <span className="text-[13px] text-muted">
            {goal.offers === 0
              ? "No offers yet. More partners are joining."
              : `${goal.offers} ${goal.offers === 1 ? "offer" : "offers"} from licensed partners`}
          </span>
          {goal.lowestTotal !== null && (
            <span className="self-start rounded-lg bg-mint-light px-2.5 py-1 text-xs font-extrabold text-brand-text">
              Lowest total: {formatNaira(goal.lowestTotal)}
              {config.plans
                ? ""
                : ` for ${formatNaira(goal.amount)}${goal.termMonths ? ` over ${termLabel(goal.termMonths)}` : ""}`}
            </span>
          )}
        </span>
        <span
          aria-hidden="true"
          className={`flex size-14 shrink-0 items-center justify-center rounded-full ${CATEGORY_LOOK[goal.category].tint}`}
        >
          <Icon name={CATEGORY_LOOK[goal.category].icon} size={24} strokeWidth={1.9} />
        </span>
      </Link>
    </section>
  );
}

function MoreCard({
  href,
  title,
  text,
  picture,
  alt,
  tint,
}: {
  href: string;
  title: string;
  text: string;
  picture: "tips-climb" | "build-jar" | "disputes-check";
  alt: string;
  tint: string;
}) {
  return (
    <Link href={href} prefetch={false} className="flex items-center gap-3 rounded-3xl bg-card p-4">
      <span className="flex grow flex-col">
        <span className="text-[15px] font-extrabold">{title}</span>
        <span className="text-[13px] leading-snug text-muted">{text}</span>
      </span>
      <span
        className={`flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full ${tint}`}
      >
        <Image
          src={`/illustrations/${picture}.webp`}
          alt={alt}
          width={86}
          height={64}
          className="h-16 w-auto max-w-none"
        />
      </span>
    </Link>
  );
}
