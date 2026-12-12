import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BandScale } from "@/components/BandScale";
import { ExampleBadge } from "@/components/ExampleBadge";
import { Illustration } from "@/components/Illustration";
import { Icon } from "@/components/Icon";
import { ScoreRing } from "@/components/ScoreRing";
import { TabBar, type TabId } from "@/components/TabBar";
import { reportSummary, scoreChange, type CreditReport } from "@/domain/credit";
import { formatDayMonth, formatMonth } from "@/lib/format";
import { findSampleUser, loadSampleReport, SAMPLE_USERS } from "@/server/sample-users";

export const dynamicParams = false;

export function generateStaticParams() {
  return SAMPLE_USERS.map((u) => ({ sample: u.slug }));
}

type Props = { params: Promise<{ sample: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const user = findSampleUser((await params).sample);
  return { title: user ? `Home · ${user.firstName} (example)` : "Home" };
}

export default async function HomePage({ params }: Props) {
  const user = findSampleUser((await params).sample);
  if (!user) notFound();
  const result = await loadSampleReport(user);

  const hrefFor = (tab: TabId) =>
    tab === "home" ? `/home/${user.slug}` : `/soon?screen=${tab}&from=${user.slug}`;

  return (
    <>
      <main className="flex flex-col gap-5 px-4 pb-32">
        <header className="flex h-[60px] items-center justify-between pl-1">
          <div className="flex items-center gap-2.5">
            <span
              className="flex size-10 items-center justify-center rounded-full bg-lilac text-base font-extrabold"
              aria-hidden="true"
            >
              {user.firstName[0]}
            </span>
            <span className="text-[17px] font-extrabold">Hi, {user.firstName}</span>
            <ExampleBadge />
          </div>
          <Link
            href={`/soon?screen=notifications&from=${user.slug}`}
            prefetch={false}
            aria-label="Notifications"
            className="flex size-11 items-center justify-center rounded-full bg-card"
          >
            <Icon name="bell" size={20} />
          </Link>
        </header>

        {result.status === "found" ? (
          <ScoreSection report={result.report} />
        ) : (
          <NoFileSection slug={user.slug} checkedAt={result.checkedAt} />
        )}

        <p className="px-1 text-[13px] leading-relaxed text-muted">
          Example data from the credit bureau mock. {user.firstName} isn&apos;t a real person.
        </p>
        <Link
          href="/"
          className="flex min-h-11 items-center px-1 text-[15px] font-extrabold text-brand-text"
        >
          Pick another sample person
        </Link>
      </main>
      <TabBar active="home" hrefFor={hrefFor} />
    </>
  );
}

function ScoreSection({ report }: { report: CreditReport }) {
  const change = scoreChange(report);
  const previous = report.scoreHistory.at(-2);
  const summary = reportSummary(report);

  return (
    <>
      <section
        className="flex flex-col items-center rounded-[32px] bg-card px-5 pt-5 pb-5"
        aria-labelledby="score-heading"
      >
        <h2 id="score-heading" className="sr-only">
          Your credit score
        </h2>
        <p className="mb-2 text-xs font-semibold text-muted">
          Updated {formatDayMonth(report.pulledAt)}
        </p>
        <ScoreRing score={report.score} />
        <div className="mt-4 w-full">
          <BandScale current={report.scoreBand} />
        </div>
        <div className="mt-4 flex w-full items-center gap-3 border-t border-divider pt-3.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-mint-light text-brand-text">
            <Icon name="rocket" size={20} strokeWidth={2} />
          </span>
          <div className="flex grow flex-col">
            {change !== null && previous ? (
              <>
                <span
                  className={`text-base font-extrabold ${change >= 0 ? "text-brand-text" : "text-ink"}`}
                >
                  {change >= 0 ? `+${change}` : `−${Math.abs(change)}`}{" "}
                  {Math.abs(change) === 1 ? "point" : "points"}
                </span>
                <span className="text-xs font-semibold text-muted">
                  since {formatMonth(previous.recordedAt)} · was {previous.score}
                </span>
              </>
            ) : (
              <span className="text-sm font-semibold">This is your first report</span>
            )}
          </div>
        </div>
      </section>

      {summary.recordsToCheck > 0 && (
        <section className="flex flex-col gap-2 rounded-[26px] bg-peach p-[18px]">
          <p className="text-[17px] font-extrabold">
            {summary.recordsToCheck === 1
              ? "1 record doesn't look like yours"
              : `${summary.recordsToCheck} records don't look like yours`}
          </p>
          <p className="text-sm leading-relaxed text-[#5a2a10]">
            You can ask CRC to check it. Your full report and disputes arrive in the next
            milestones.
          </p>
        </section>
      )}

      <section className="flex flex-col gap-3" aria-labelledby="glance-heading">
        <h2 id="glance-heading" className="px-1 text-xl font-extrabold tracking-[-0.3px]">
          Your report at a glance
        </h2>
        <dl className="grid grid-cols-3 gap-2">
          <Stat label={summary.accounts === 1 ? "Account" : "Accounts"} value={summary.accounts} />
          <Stat
            label={summary.latePayments === 1 ? "Late payment" : "Late payments"}
            value={summary.latePayments}
            tint={summary.latePayments > 0 ? "bg-peach" : "bg-card"}
          />
          <Stat label="Searches in 6 months" value={summary.searchesLastSixMonths} />
        </dl>
      </section>
    </>
  );
}

function Stat({ label, value, tint = "bg-card" }: { label: string; value: number; tint?: string }) {
  return (
    <div className={`flex flex-col gap-0.5 rounded-[18px] p-3 ${tint}`}>
      <dd className="text-[28px] leading-tight font-extrabold">{value}</dd>
      <dt className="order-last text-[13px] leading-snug font-semibold text-muted-strong">
        {label}
      </dt>
    </div>
  );
}

function NoFileSection({ slug, checkedAt }: { slug: string; checkedAt: string }) {
  return (
    <section className="flex flex-col items-center gap-3 rounded-[32px] bg-lilac px-5 pt-4 pb-6 text-center">
      <Illustration
        name="build-jar"
        alt="A smiling man dropping a coin into a savings jar with a plant growing from it"
        priority
      />
      <h2 className="text-[22px] font-extrabold tracking-[-0.4px]">No credit file yet</h2>
      <p className="text-[15px] leading-relaxed text-[#3a2a8c]">
        CRC has no credit history for you yet. That&apos;s common, and it isn&apos;t a bad mark.
        Your tips will show simple ways to start one.
      </p>
      <p className="text-xs font-semibold text-[#3a2a8c]">Checked {formatDayMonth(checkedAt)}</p>
      <Link
        href={`/soon?screen=build&from=${slug}`}
        prefetch={false}
        className="mt-1 flex min-h-12 w-full items-center justify-center rounded-full bg-brand text-[15px] font-extrabold text-ink"
      >
        See how to start
      </Link>
    </section>
  );
}
