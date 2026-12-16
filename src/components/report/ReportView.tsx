import Link from "next/link";
import { Illustration } from "@/components/Illustration";
import type { CreditReport } from "@/domain/credit";
import { accountView, recentSearches, searchView } from "@/domain/report-view";
import { formatDate, plural } from "@/lib/format";
import { Disclosure } from "./Disclosure";
import { avatarTint, TONE_TEXT } from "./tones";

export type ReportTab = "accounts" | "searches" | "disputes";
export const REPORT_TABS: ReportTab[] = ["accounts", "searches", "disputes"];

export function parseTab(value: string | undefined): ReportTab {
  return REPORT_TABS.includes(value as ReportTab) ? (value as ReportTab) : "accounts";
}

type Stored = { status: "found"; report: CreditReport } | { status: "no_file"; checkedAt: string };

/** The Report screen, shared by signed-in people and the examples. */
export function ReportView({
  stored,
  tab,
  open,
  base,
  disputesHref,
  note,
}: {
  stored: Stored;
  tab: ReportTab;
  open?: string;
  /** Path of this screen, for the tab links. */
  base: string;
  disputesHref: string;
  note?: React.ReactNode;
}) {
  const report = stored.status === "found" ? stored.report : null;
  const accounts = report ? report.accounts.map((a) => accountView(a, report.pulledAt)) : [];
  const searches = report ? report.enquiries.map(searchView) : [];
  const toCheck = accounts.filter((a) => a.needsCheck);
  const dated = report ? report.pulledAt : stored.status === "no_file" ? stored.checkedAt : "";

  const counts: Record<ReportTab, number> = {
    accounts: accounts.length,
    searches: searches.length,
    disputes: 0,
  };
  const names: Record<ReportTab, string> = {
    accounts: "Accounts",
    searches: "Searches",
    disputes: "Disputes",
  };

  return (
    <main className="flex flex-col gap-3.5 px-5 pt-[18px] pb-32">
      <div className="flex flex-col gap-0.5">
        <h1 className="text-4xl leading-[1.1] font-extrabold tracking-[-1.2px]">Report</h1>
        <p className="text-[13px] font-semibold text-muted">
          CRC Credit Bureau · {formatDate(dated)}
        </p>
      </div>

      <nav
        aria-label="Report sections"
        className="grid grid-cols-3 gap-1 rounded-full bg-track p-1"
      >
        {REPORT_TABS.map((t) => (
          <Link
            key={t}
            href={`${base}?tab=${t}`}
            scroll={false}
            aria-current={t === tab ? "page" : undefined}
            className={`flex min-h-11 items-center justify-center rounded-full text-[13px] font-extrabold ${
              t === tab ? "bg-card text-ink" : "text-muted-strong"
            }`}
          >
            {names[t]} · {counts[t]}
          </Link>
        ))}
      </nav>

      {!report && (
        <section className="flex flex-col gap-1.5 rounded-[26px] bg-lilac p-[18px]">
          <p className="text-[17px] font-extrabold">No credit file at CRC yet</p>
          <p className="text-sm leading-relaxed text-[#3a2a8c]">
            CRC has no record of loans or payments for you. That&apos;s common, and it isn&apos;t a
            bad mark. Your record starts with your first loan, phone plan or credit builder.
          </p>
        </section>
      )}

      {tab === "accounts" && (
        <>
          {toCheck.map((a) => (
            <section key={a.id} className="flex flex-col gap-2.5 rounded-[26px] bg-peach p-[18px]">
              <p className="text-[17px] leading-snug font-extrabold">
                1 {a.title.toLowerCase()} doesn&apos;t look like yours
              </p>
              <p className="text-sm leading-relaxed text-[#5a2a10]">
                {a.title} · {a.lender} · {a.amount}.{" "}
                {a.facts.find((f) => f.label === "Doesn't match")?.value} doesn&apos;t match yours.
              </p>
              <Link
                href={disputesHref}
                prefetch={false}
                className="flex min-h-11 items-center self-start rounded-full bg-ink px-5 text-[15px] font-extrabold text-white"
              >
                This isn&apos;t mine
              </Link>
            </section>
          ))}
          <div className="mt-0.5 flex items-baseline justify-between px-0.5">
            <h2 className="text-xl font-extrabold tracking-[-0.3px]">Your accounts</h2>
            <span className="text-[13px] font-semibold text-muted">Last 12 months</span>
          </div>
          {accounts.length === 0 ? (
            <Empty
              title="No accounts on your report yet"
              body="When you take a loan, a phone plan or a credit builder and pay on time, it shows up here and starts your record."
            />
          ) : (
            <div className="rounded-3xl bg-card px-4 py-1">
              {accounts.map((a, i) => (
                <Disclosure
                  key={a.id}
                  id={a.id}
                  open={open === a.id}
                  last={i === accounts.length - 1}
                  summary={
                    <>
                      <span className="flex items-center gap-3">
                        <Avatar letters={a.initials} />
                        <span className="flex grow flex-col">
                          <span className="text-[15px] font-extrabold">{a.title}</span>
                          <span className="text-[13px] text-muted">{a.sub}</span>
                        </span>
                        <span className="flex flex-col items-end">
                          <span className="text-[15px] font-extrabold">{a.amount}</span>
                          <span className="text-xs text-muted">{a.amountLabel}</span>
                        </span>
                      </span>
                      <span className="flex items-center gap-2 pl-[52px]">
                        <span role="img" aria-label={a.stripLabel} className="flex gap-[3px]">
                          {a.months.map((m) => (
                            <span
                              key={m.label}
                              className={`h-2 w-2.5 rounded-[3px] ${m.status === "on_time" ? "bg-brand" : m.status === "late" ? "bg-late" : "bg-track"}`}
                            />
                          ))}
                        </span>
                        <span
                          className={`text-xs font-extrabold whitespace-nowrap ${TONE_TEXT[a.tone]}`}
                        >
                          {a.note}
                        </span>
                      </span>
                    </>
                  }
                >
                  <dl className="grid grid-cols-2 gap-x-2.5 gap-y-2 rounded-2xl bg-page p-3">
                    {a.facts.map((f) => (
                      <div key={f.label} className="flex flex-col">
                        <dt className="text-xs text-muted">{f.label}</dt>
                        <dd className="text-sm font-extrabold">{f.value}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="text-sm leading-relaxed text-[#3a3d47]">{a.detail}</p>
                  {a.needsCheck && (
                    <Link
                      href={disputesHref}
                      prefetch={false}
                      className="flex min-h-11 items-center self-start text-sm font-extrabold text-brand-text"
                    >
                      This isn&apos;t mine
                    </Link>
                  )}
                </Disclosure>
              ))}
            </div>
          )}
        </>
      )}

      {tab === "searches" && (
        <>
          <section className="flex flex-col gap-2.5 rounded-[26px] bg-sky p-[18px]">
            <p className="text-[17px] font-extrabold">
              {plural(report ? recentSearches(report).length : 0, "search", "searches")} in the last
              6 months
            </p>
            <p className="text-sm leading-relaxed text-[#1e3a5f]">
              A lender adds a search when you apply for credit. Many searches close together can
              worry lenders. Checking your own report on Cashara never adds one.
            </p>
          </section>
          <h2 className="mt-0.5 px-0.5 text-xl font-extrabold tracking-[-0.3px]">
            Lender searches
          </h2>
          {searches.length === 0 ? (
            <Empty
              title="No lender searches"
              body="No lender has looked at your report. Searches only appear when you apply for credit."
            />
          ) : (
            <div className="rounded-3xl bg-card px-4 py-1">
              {searches.map((s, i) => (
                <Disclosure
                  key={s.id}
                  id={s.id}
                  open={open === s.id}
                  last={i === searches.length - 1}
                  summary={
                    <span className="flex items-center gap-3">
                      <Avatar letters={s.initials} />
                      <span className="flex grow flex-col">
                        <span className="text-[15px] font-extrabold">{s.lender}</span>
                        <span className="text-[13px] text-muted">{s.when}</span>
                      </span>
                    </span>
                  }
                >
                  <p className="text-sm leading-relaxed text-[#3a3d47]">{s.detail}</p>
                  <Link
                    href={disputesHref}
                    prefetch={false}
                    className="flex min-h-11 items-center self-start text-sm font-extrabold text-brand-text"
                  >
                    I didn&apos;t apply for this
                  </Link>
                </Disclosure>
              ))}
            </div>
          )}
        </>
      )}

      {tab === "disputes" && (
        <>
          <section className="flex flex-col items-center gap-2 rounded-[26px] bg-card px-5 pt-3 pb-5 text-center">
            <Illustration
              name="disputes-check"
              alt="A woman checking a document with a magnifying glass"
              width={240}
              height={180}
            />
            <h2 className="text-lg font-extrabold">No disputes yet</h2>
            <p className="text-sm leading-relaxed text-muted">
              If something on your report looks wrong, you can ask CRC to check it. It&apos;s free.
            </p>
          </section>
          {toCheck.map((a) => (
            <section key={a.id} className="flex flex-col gap-2.5 rounded-[26px] bg-peach p-[18px]">
              <div className="flex flex-col gap-0.5">
                <span className="text-[17px] font-extrabold">1 record may not be yours</span>
                <span className="text-sm text-[#5a2a10]">
                  {a.title} · {a.lender} · {a.amount}
                </span>
              </div>
              <Link
                href={disputesHref}
                prefetch={false}
                className="flex min-h-11 items-center self-start rounded-full bg-ink px-5 text-[15px] font-extrabold text-white"
              >
                Start a dispute
              </Link>
            </section>
          ))}
          <h2 className="mt-1 px-0.5 text-xl font-extrabold tracking-[-0.3px]">
            How a dispute works
          </h2>
          <ol className="rounded-3xl bg-card px-4 py-1">
            {[
              ["Tell us what's wrong", "Pick the record and say why it isn't right."],
              ["We prepare a letter for CRC", "You check it before we send it."],
              [
                "CRC checks with the lender",
                "We'll tell you how long this usually takes once CRC confirms it.",
              ],
              ["You see the result here", "We'll tell you as soon as it changes."],
            ].map(([title, text], i, all) => (
              <li
                key={title}
                className={`flex items-start gap-3 py-3 ${i < all.length - 1 ? "border-b border-divider" : ""}`}
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-mint-light text-sm font-extrabold text-brand-text">
                  {i + 1}
                </span>
                <span className="flex flex-col">
                  <span className="text-[15px] font-extrabold">{title}</span>
                  <span className="text-[13px] leading-snug text-muted">{text}</span>
                </span>
              </li>
            ))}
          </ol>
        </>
      )}

      {note}
    </main>
  );
}

function Avatar({ letters }: { letters: string }) {
  return (
    <span
      aria-hidden="true"
      className={`flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${avatarTint(letters)}`}
    >
      {letters}
    </span>
  );
}

function Empty({ title, body }: { title: string; body: string }) {
  return (
    <section className="flex flex-col gap-1.5 rounded-3xl bg-card p-5">
      <p className="text-[15px] font-extrabold">{title}</p>
      <p className="text-sm leading-relaxed text-muted">{body}</p>
    </section>
  );
}
