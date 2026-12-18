import Image from "next/image";
import Link from "next/link";
import { GuidesCard } from "@/components/guides/GuidesCard";
import { sendTipFeedback } from "@/app/tips/actions";
import { Icon } from "@/components/Icon";
import { Illustration } from "@/components/Illustration";
import { Disclosure } from "@/components/report/Disclosure";
import type { ScoreBand } from "@/domain/credit";
import type { Factor, FactorStatus } from "@/domain/tips/factors";
import type { GoalCategory } from "@/domain/tips/goals";
import { say } from "@/i18n";
import type { Messages } from "@/i18n/en";
import { getMessages } from "@/server/i18n";
import { scoreStages } from "@/domain/tips/stages";
import type { TipView } from "@/server/tips";
import { TipFeedback } from "./TipFeedback";

const DOT: Record<FactorStatus, string> = {
  needs_action: "bg-status-action",
  nearly_there: "bg-status-near",
  looking_good: "bg-status-good",
};

const FACTOR_ICONS: Record<Factor["id"], string> = {
  payments: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  records: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4",
  length: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 3",
  searches: "M3 10l9-6 9 6M5 10v9M19 10v9M9 10v9M15 10v9M3 21h18",
  owed: "M3 7h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H3zM3 7l3-3h11v3M16 13h2",
  unpaid: "M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6zM9 12l2 2 4-4",
};

const FACTOR_TINT: Record<FactorStatus, string> = {
  needs_action: "bg-peach",
  nearly_there: "bg-lemon",
  looking_good: "bg-mint",
};

export async function TipsView({
  score,
  stage,
  base,
  tips,
  factors,
  goal,
  goalHref,
  hrefs,
  live,
  note,
}: {
  score: number | null;
  stage?: string;
  base: string;
  tips: TipView[];
  factors: Factor[];
  goal: GoalCategory | null;
  goalHref: string | null;
  hrefs: { report: string; build: string };
  /** False on example pages: feedback isn't saved. */
  live: boolean;
  note?: React.ReactNode;
}) {
  const all = await getMessages();
  const m = all.tipsScreen;
  const stages = scoreStages(score, all.stages, all.report.bands);
  const selected =
    stages.find((s) => s.band === (stage as ScoreBand)) ??
    stages.find((s) => s.kind === "current") ??
    stages[0]!;
  const active = tips.filter((t) => t.state !== "done");
  const next = active.slice(0, 2);
  const factorHref = (f: Factor) => {
    if (!f.link) return null;
    if (f.link.target === "report-accounts")
      return `${hrefs.report}?tab=accounts${f.link.id ? `&open=${f.link.id}#${f.link.id}` : ""}`;
    if (f.link.target === "report-searches") return `${hrefs.report}?tab=searches`;
    if (f.link.target === "build") return hrefs.build;
    return "#all-tips";
  };

  return (
    <main className="pb-32">
      <section className="relative min-h-[266px] overflow-hidden bg-mint px-5 pt-7 pb-16">
        <div className="absolute top-3 right-2">
          <Illustration name="tips-climb" alt={m.illustrationAlt} priority />
        </div>
        <h1 className="relative text-4xl leading-[1.1] font-extrabold tracking-[-1.2px]">
          {m.title}
        </h1>
        <p className="relative mt-2 max-w-[200px] text-base leading-snug font-semibold text-[#1f4d36]">
          {m.subtitle}
        </p>
      </section>

      <section className="relative mx-4 -mt-11 flex flex-col gap-3.5 rounded-[28px] bg-card px-3 pt-[18px] pb-4">
        <div className="relative">
          <div
            aria-hidden="true"
            className="absolute top-[31px] right-[12.5%] left-[12.5%] h-1.5 rounded bg-track"
          />
          {score !== null && (
            <div
              aria-hidden="true"
              className="absolute top-[31px] left-[12.5%] h-1.5 rounded bg-brand"
              style={{
                width: `${
                  25 *
                  Math.max(
                    0,
                    stages.findIndex((s) => s.kind === "current"),
                  )
                }%`,
              }}
            />
          )}
          <nav aria-label={m.stagesAria} className="relative grid grid-cols-4">
            {stages.map((s) => {
              const on = s.band === selected.band;
              return (
                <Link
                  key={s.band}
                  href={`${base}?stage=${s.band}`}
                  scroll={false}
                  aria-current={on ? "true" : undefined}
                  aria-label={`${say(m.stageAria, { band: s.label })}${s.kind === "current" ? m.youAreHere : s.kind === "passed" ? m.passed : m.notReached}`}
                  className="flex min-h-24 flex-col items-center gap-1.5"
                >
                  <span className="flex h-[68px] items-center justify-center">
                    {s.kind === "passed" && (
                      <span className="flex size-11 items-center justify-center rounded-full bg-brand">
                        <svg
                          width="20"
                          height="20"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="#0e0f13"
                          strokeWidth="3.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M5 12l5 5 9-10" />
                        </svg>
                      </span>
                    )}
                    {s.kind === "current" && (
                      <span className="flex size-16 items-center justify-center rounded-full border-[5px] border-brand bg-card text-[19px] font-extrabold tracking-[-0.5px] shadow-[0_0_0_5px_#ddf8ea]">
                        {score}
                      </span>
                    )}
                    {s.kind === "ahead" && (
                      <span className="flex size-11 items-center justify-center rounded-full border-[3px] border-[#d9d8d2] bg-card text-[#6b6e78]">
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <rect x="5" y="11" width="14" height="10" rx="2" />
                          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                        </svg>
                      </span>
                    )}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-sm ${on ? "bg-ink font-extrabold text-white" : "font-semibold text-muted-strong"}`}
                  >
                    {s.label}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="flex flex-col gap-1 rounded-[18px] bg-page px-4 py-3.5" aria-live="polite">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[15px] font-extrabold">{selected.title}</span>
            <span className="text-xs font-extrabold whitespace-nowrap text-muted-strong">
              {selected.range}
            </span>
          </div>
          <p className="text-sm leading-relaxed text-muted-strong">{selected.text}</p>
        </div>
      </section>

      <div className="flex flex-col gap-7 px-5 pt-6">
        <p className="text-sm text-muted">
          {goal ? (
            <>
              {m.forGoal} <strong className="text-ink">{all.goals[goal].noun}</strong>
              {goalHref && (
                <>
                  {" · "}
                  <Link href={goalHref} className="font-extrabold text-brand-text">
                    {m.change}
                  </Link>
                </>
              )}
            </>
          ) : goalHref ? (
            <Link
              href={goalHref}
              className="flex min-h-12 items-center justify-between rounded-[20px] bg-card px-4 text-[15px] font-extrabold text-ink"
            >
              {m.pickGoal}
              <Icon name="chevron" size={18} />
            </Link>
          ) : (
            m.noGoal
          )}
        </p>

        <section className="flex flex-col gap-3.5" aria-labelledby="next-heading">
          <h2 id="next-heading" className="text-[22px] font-extrabold tracking-[-0.4px]">
            {m.nextSteps}
          </h2>
          {next.length === 0 ? (
            <div className="flex flex-col gap-1.5 rounded-[22px] bg-card p-4">
              <p className="text-[17px] font-extrabold">{m.nothingUrgent}</p>
              <p className="text-sm leading-relaxed text-muted">{m.keepPaying}</p>
            </div>
          ) : (
            <ol className="flex flex-col">
              {next.map((t, i) => (
                <li key={t.key} className="flex gap-3">
                  <div className="flex w-8 shrink-0 flex-col items-center">
                    <span className="mt-4 flex size-8 items-center justify-center rounded-full bg-brand-text text-sm font-extrabold text-white">
                      {i + 1}
                    </span>
                    {i < next.length - 1 && <span className="mt-1 w-[3px] grow bg-[#d3e9dc]" />}
                  </div>
                  <div className="mb-3 flex grow flex-col gap-1.5 rounded-[22px] bg-card p-4">
                    {i === 0 && (
                      <span className="self-start rounded-lg bg-violet px-2.5 py-1 text-xs font-extrabold text-white">
                        {m.biggestImpact}
                      </span>
                    )}
                    <span className="text-[17px] leading-snug font-extrabold">{t.title}</span>
                    <span className="text-sm leading-relaxed text-muted">{t.detail}</span>
                    {t.progressTarget !== null && <Progress tip={t} m={m} />}
                    <TipFeedback
                      m={m}
                      action={live && t.id ? sendTipFeedback.bind(null, t.id) : null}
                    />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        {tips.length > 0 && (
          <section
            id="all-tips"
            className="flex scroll-mt-6 flex-col gap-3"
            aria-labelledby="all-heading"
          >
            <h2 id="all-heading" className="text-[22px] font-extrabold tracking-[-0.4px]">
              {say(m.allTips, { n: tips.length })}
            </h2>
            <div className="rounded-3xl bg-card px-4 py-1">
              {tips.map((t, i) => (
                <Disclosure
                  key={t.key}
                  id={`tip-${t.key.replace(/[^a-z0-9-]/gi, "-")}`}
                  last={i === tips.length - 1}
                  summary={
                    <span className="flex items-center gap-3">
                      <StateBadge state={t.state} n={i + 1} />
                      <span className="flex grow flex-col">
                        <span
                          className={`text-[15px] font-extrabold ${t.state === "done" ? "text-muted-strong" : ""}`}
                        >
                          {t.title}
                        </span>
                        <span
                          className={`text-[13px] font-semibold ${t.state === "done" ? "text-brand-text" : t.state === "in_progress" ? "text-violet-text" : "text-muted"}`}
                        >
                          {m.states[t.state]}
                          {t.progressTarget !== null && t.state !== "done"
                            ? ` · ${say(m.progressOf, { n: t.progressCurrent ?? 0, total: t.progressTarget })}`
                            : ""}
                        </span>
                      </span>
                    </span>
                  }
                >
                  <p className="text-sm leading-relaxed text-[#3a3d47]">{t.detail}</p>
                  {t.state !== "done" && (
                    <TipFeedback
                      m={m}
                      action={live && t.id ? sendTipFeedback.bind(null, t.id) : null}
                    />
                  )}
                </Disclosure>
              ))}
            </div>
          </section>
        )}

        <section className="flex flex-col gap-3" aria-labelledby="factors-heading">
          <h2 id="factors-heading" className="text-[22px] font-extrabold tracking-[-0.4px]">
            {m.shaping}
          </h2>
          <div className="flex flex-col gap-3">
            {factors.map((f) => {
              const href = factorHref(f);
              return (
                <div key={f.id} className="rounded-[22px] bg-card px-4">
                  <Disclosure
                    id={`factor-${f.id}`}
                    last
                    summary={
                      <span className="flex items-center gap-3">
                        <span
                          aria-hidden="true"
                          className={`flex size-11 shrink-0 items-center justify-center rounded-full ${FACTOR_TINT[f.status]}`}
                        >
                          <svg
                            width="22"
                            height="22"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d={FACTOR_ICONS[f.id]} />
                          </svg>
                        </span>
                        <span className="flex grow flex-col gap-0.5">
                          <span className="text-[15px] font-extrabold">{f.name}</span>
                          <span className="text-sm text-muted-strong">{f.value}</span>
                          <span className="mt-0.5 flex items-center gap-1.5 text-[13px] font-extrabold">
                            <span
                              className={`size-[9px] rounded-full ${DOT[f.status]}`}
                              aria-hidden="true"
                            />
                            {all.factors.statuses[f.status]}
                          </span>
                        </span>
                      </span>
                    }
                  >
                    <p className="text-sm leading-relaxed text-[#3a3d47]">{f.detail}</p>
                    {f.link && href && (
                      <Link
                        href={href}
                        className="flex min-h-11 items-center self-start text-sm font-extrabold text-brand-text"
                      >
                        {f.link.label}
                      </Link>
                    )}
                  </Disclosure>
                </div>
              );
            })}
          </div>
        </section>

        <Link
          href={hrefs.build}
          className="flex items-center gap-3.5 rounded-3xl bg-card p-[18px] text-ink"
        >
          <span className="flex grow flex-col gap-1">
            <span className="text-[17px] font-extrabold">{m.shortHistory}</span>
            <span className="text-sm leading-relaxed text-muted">{m.shortHistoryBody}</span>
          </span>
          <Image
            src="/illustrations/build-jar.webp"
            alt=""
            width={64}
            height={64}
            className="size-16 shrink-0 rounded-full object-cover object-[50%_35%]"
          />
        </Link>

        <GuidesCard />

        {note}
      </div>
    </main>
  );
}

function Progress({ tip, m }: { tip: TipView; m: Messages["tipsScreen"] }) {
  const current = tip.progressCurrent ?? 0;
  const target = tip.progressTarget ?? 1;
  return (
    <div className="flex flex-col gap-1.5 pt-1">
      <div className="flex justify-between text-[13px]">
        <span className="font-extrabold">{say(m.progressOf, { n: current, total: target })}</span>
        <span className="text-muted">{m.states[tip.state]}</span>
      </div>
      <div
        role="img"
        aria-label={say(m.progressDone, { n: current, total: target })}
        className="h-2 overflow-hidden rounded bg-violet-light"
      >
        <div
          className="h-2 rounded bg-violet"
          style={{ width: `${Math.min(100, (current / target) * 100)}%` }}
        />
      </div>
    </div>
  );
}

function StateBadge({ state, n }: { state: TipView["state"]; n: number }) {
  if (state === "done") {
    return (
      <span
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand"
        aria-hidden="true"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#0e0f13"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 12l5 5 9-10" />
        </svg>
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`flex size-8 shrink-0 items-center justify-center rounded-full text-[13px] font-extrabold ${
        state === "in_progress"
          ? "bg-violet text-white"
          : "border-2 border-[#d9d8d2] text-muted-strong"
      }`}
    >
      {n}
    </span>
  );
}
