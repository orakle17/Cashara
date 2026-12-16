import Link from "next/link";
import { BandScale } from "@/components/BandScale";
import { Icon } from "@/components/Icon";
import { Illustration } from "@/components/Illustration";
import { ScoreRing } from "@/components/ScoreRing";
import { scoreChange, type CreditReport } from "@/domain/credit";
import { homeFeed } from "@/domain/report-view";
import { avatarTint, TONE_TEXT } from "@/components/report/tones";
import { formatDayMonth, formatMonth } from "@/lib/format";

/** Home's score card, record warning and summary: shared by real users and the examples. */
export function ScoreSection({
  report,
  reportHref,
  children,
}: {
  report: CreditReport;
  reportHref: string;
  /** Shown between the score card and the feed (Home's "Your next moves"). */
  children?: React.ReactNode;
}) {
  const change = scoreChange(report);
  const previous = report.scoreHistory.at(-2);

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

      {children}
      <LatestFeed report={report} reportHref={reportHref} />
    </>
  );
}

export function NoFileSection({ startHref, checkedAt }: { startHref: string; checkedAt: string }) {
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
        href={startHref}
        prefetch={false}
        className="mt-1 flex min-h-12 w-full items-center justify-center rounded-full bg-brand text-[15px] font-extrabold text-ink"
      >
        See how to start
      </Link>
    </section>
  );
}

/** "Latest on your report": records to check first, then the newest events. Each opens on Report. */
function LatestFeed({ report, reportHref }: { report: CreditReport; reportHref: string }) {
  const items = homeFeed(report);
  if (items.length === 0) return null;
  return (
    <section className="flex flex-col gap-2.5" aria-labelledby="latest-heading">
      <div className="flex items-baseline justify-between px-1">
        <h2 id="latest-heading" className="text-xl font-extrabold tracking-[-0.3px]">
          Latest on your report
        </h2>
        <Link href={reportHref} className="text-sm font-extrabold text-brand-text">
          See report
        </Link>
      </div>
      <ul className="rounded-3xl bg-card px-4 py-1">
        {items.map((item, i) => (
          <li key={item.key} className={i < items.length - 1 ? "border-b border-divider" : ""}>
            <Link
              href={`${reportHref}?tab=${item.target.tab}&open=${item.target.id}#${item.target.id}`}
              className="flex min-h-16 items-center gap-3 py-3 text-ink"
            >
              <span
                aria-hidden="true"
                className={`flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${avatarTint(item.initials)}`}
              >
                {item.initials}
              </span>
              <span className="flex grow flex-col">
                <span className="text-[15px] font-extrabold">{item.title}</span>
                <span className="text-[13px] text-muted">{item.sub}</span>
              </span>
              <span className={`text-[13px] font-extrabold ${TONE_TEXT[item.tone]}`}>
                {item.status}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
