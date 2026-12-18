import Image from "next/image";
import Link from "next/link";
import { ExampleBadge } from "@/components/ExampleBadge";
import { Icon } from "@/components/Icon";
import { Illustration } from "@/components/Illustration";
import { handoffText } from "@/domain/offers/handoff";
import type { GoalPreview } from "@/domain/offers/match";
import {
  CATEGORY_SEARCH,
  categoryWords,
  OFFER_CATEGORIES,
  termLabel,
  type OfferCategory,
} from "@/domain/offers/search";
import { say } from "@/i18n";
import type { Messages } from "@/i18n/en";
import { getMessages } from "@/server/i18n";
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

export async function OffersHome({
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
  const all = await getMessages();
  const m = all.offersHome;
  const words = all.offerWords;
  return (
    <main className="pb-32">
      <section className="relative min-h-[250px] overflow-hidden bg-peach px-5 pt-7 pb-16">
        <div className="absolute top-3 right-2">
          <Illustration name="offers-gift" alt={m.illustrationAlt} priority />
        </div>
        <h1 className="relative text-4xl leading-[1.1] font-extrabold tracking-[-1.2px]">
          {m.title}
        </h1>
        <p className="relative mt-2 max-w-[190px] text-base leading-snug font-semibold text-[#5a2a10]">
          {m.subtitle}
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
        <GoalCard goal={goal} base={base} goalHref={goalHref} m={m} words={words} />

        <section aria-labelledby="categories" className="flex flex-col gap-2.5">
          <h2 id="categories" className="px-1 text-xl font-extrabold tracking-[-0.3px]">
            {m.compare}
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
                    {words.categories[c].label}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {recent.length > 0 && (
          <section aria-labelledby="recent" className="flex flex-col rounded-3xl bg-card px-4 py-2">
            <h2 id="recent" className="pt-1 pb-1 text-[17px] font-extrabold">
              {m.recent}
            </h2>
            {recent.map((r, i) => {
              const config = categoryWords(r.category, words);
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
            {m.applications}
          </h2>
          {applications.length === 0 ? (
            <p className="text-sm leading-relaxed text-muted">{m.noApplications}</p>
          ) : (
            <ul className="flex flex-col">
              {applications.map((a, i) => {
                const partner = a.partner.replace(/\s*\(example\)$/, "");
                const t = handoffText(a.status, partner, words.handoff);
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
                      {a.amount ? ` · ${formatNaira(a.amount)}` : ""} ·{" "}
                      {say(m.reference, { ref: a.reference })}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="more" className="flex flex-col gap-2.5">
          <h2 id="more" className="px-1 text-xl font-extrabold tracking-[-0.3px]">
            {m.getMore}
          </h2>
          <MoreCard
            href={more.hrefs.tips}
            title={m.finishTips}
            text={
              more.tipsLeft > 0
                ? say(more.tipsLeft === 1 ? m.stepsOne : m.stepsMany, { n: more.tipsLeft })
                : m.keepPaying
            }
            picture="tips-climb"
            alt={m.tipsAlt}
            tint="bg-mint"
          />
          {more.recordsToCheck > 0 && (
            <MoreCard
              href={more.hrefs.disputes}
              title={m.fixRecord}
              text={m.fixRecordText}
              picture="disputes-check"
              alt={m.fixAlt}
              tint="bg-violet-light"
            />
          )}
          <MoreCard
            href={more.hrefs.build}
            title={m.buildLonger}
            text={m.buildLongerText}
            picture="build-jar"
            alt={m.buildAlt}
            tint="bg-lilac"
          />
        </section>

        {latest.length > 0 && (
          <section aria-labelledby="latest" className="flex flex-col gap-2.5">
            <h2 id="latest" className="px-1 text-xl font-extrabold tracking-[-0.3px]">
              {m.latest}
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
                      {words.categories[o.category].label}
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
          <strong className="text-ink">{m.notALender}</strong> {m.disclaimer}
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
  m,
  words,
}: {
  goal: GoalPreview | null;
  base: string;
  goalHref: string | null;
  m: Messages["offersHome"];
  words: Messages["offerWords"];
}) {
  if (!goal) {
    return (
      <section className="flex flex-col gap-2 rounded-[28px] bg-card p-4">
        <h2 className="text-[17px] font-extrabold">{m.yourGoal}</h2>
        <p className="text-sm leading-relaxed text-muted">{m.chooseGoalText}</p>
        {goalHref && (
          <Link
            href={goalHref}
            prefetch={false}
            className="flex min-h-11 items-center self-start text-sm font-extrabold text-brand-text"
          >
            {m.chooseGoal}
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
        {m.yourGoal}
      </h2>
      <Link
        href={`${base}/${goal.category}?${qs.toString()}`}
        prefetch={false}
        className="flex items-center gap-3"
      >
        <span className="flex grow flex-col gap-1">
          <span className="self-start rounded-lg bg-page px-2.5 py-1 text-xs font-extrabold">
            {words.categories[goal.category].label}
          </span>
          <span className="text-[16px] font-extrabold">
            {goal.examples ? m.previewExamples : m.seeOffers}
          </span>
          <span className="text-[13px] text-muted">
            {goal.offers === 0
              ? m.noOffers
              : say(goal.offers === 1 ? m.offersOne : m.offersMany, { n: goal.offers })}
          </span>
          {goal.lowestTotal !== null && (
            <span className="self-start rounded-lg bg-mint-light px-2.5 py-1 text-xs font-extrabold text-brand-text">
              {say(m.lowest, { total: formatNaira(goal.lowestTotal) })}
              {config.plans
                ? ""
                : say(m.lowestFor, { amount: formatNaira(goal.amount) }) +
                  (goal.termMonths ? say(m.over, { term: termLabel(goal.termMonths) }) : "")}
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
