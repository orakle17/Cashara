import { getMessages } from "@/server/i18n";
import type { DisputeView } from "@/server/disputes";
import { Disclosure } from "./Disclosure";

const STATUS_STYLE: Record<DisputeView["status"], { dot: string; text: string }> = {
  submitted: { dot: "bg-status-near", text: "text-[#8a5a00]" },
  preparing_letter: { dot: "bg-status-near", text: "text-[#8a5a00]" },
  sent_to_bureau: { dot: "bg-status-near", text: "text-[#8a5a00]" },
  resolved_corrected: { dot: "bg-status-good", text: "text-brand-text" },
  resolved_unchanged: { dot: "bg-muted", text: "text-muted" },
  withdrawn: { dot: "bg-muted", text: "text-muted" },
};

/** One dispute on the Disputes tab: opens to show each step, with dates and messages. */
export async function DisputeCard({
  dispute: d,
  open,
  withdraw,
}: {
  dispute: DisputeView;
  open: boolean;
  withdraw?: () => Promise<void>;
}) {
  const m = (await getMessages()).disputes;
  const style = STATUS_STYLE[d.status];
  // The step the dispute is at now: the current one, or the ending once it's finished.
  const current = d.open ? d.steps.findLast((s) => s.state === "current") : d.steps.at(-1);
  return (
    <div className="rounded-3xl bg-card px-4">
      <Disclosure
        id={d.id}
        open={open}
        last
        summary={
          <span className="flex flex-col gap-1">
            <span className="text-[15px] font-extrabold">{d.title}</span>
            <span className="text-[13px] text-muted">{d.reason}</span>
            <span className={`flex items-center gap-1.5 text-xs font-extrabold ${style.text}`}>
              <span aria-hidden="true" className={`size-2 rounded-full ${style.dot}`} />
              {m.words[d.status]}
              {current ? ` · ${current.label}` : ""}
            </span>
          </span>
        }
      >
        <ol aria-label={m.stepsAria} className="flex flex-col">
          {d.steps.map((s, i) => (
            <li key={`${s.label}-${i}`} className="relative flex gap-3 pb-3 last:pb-0">
              {i < d.steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`absolute top-5 left-[9px] h-[calc(100%-12px)] w-0.5 ${s.state === "done" ? "bg-brand" : "bg-track"}`}
                />
              )}
              <span
                aria-hidden="true"
                className={`relative mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${
                  s.state === "upcoming"
                    ? "border-2 border-track bg-card"
                    : s.state === "current"
                      ? "bg-violet text-white"
                      : s.state === "closed"
                        ? "bg-track text-ink"
                        : "bg-brand text-ink"
                }`}
              >
                {s.state === "done" || s.state === "closed" ? "✓" : ""}
              </span>
              <span className="flex flex-col">
                <span
                  className={`text-sm font-extrabold ${s.state === "upcoming" ? "text-muted" : ""}`}
                >
                  {s.label}
                  <span className="sr-only">
                    {s.state === "done" ? m.done : s.state === "current" ? m.now : m.toCome}
                  </span>
                </span>
                {s.date && <span className="text-xs text-muted">{s.date}</span>}
                {s.message && (
                  <span className="mt-1 rounded-xl bg-mint-light px-3 py-2 text-[13px] leading-snug">
                    <span className="font-extrabold">{m.fromCashara}</span>
                    {s.message}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ol>
        <p className="text-sm leading-relaxed text-[#3a3d47]">{m.statuses[d.status].explain}</p>
        <p className="text-[13px] text-muted">{d.sub}</p>
        {d.note && (
          <p className="rounded-2xl bg-page p-3 text-sm leading-relaxed">
            <span className="font-extrabold">{m.yourNote}</span>
            {d.note}
          </p>
        )}
        {withdraw && (
          <details className="group/w">
            <summary className="flex min-h-11 cursor-pointer list-none items-center text-sm font-extrabold text-muted-strong [&::-webkit-details-marker]:hidden">
              {m.withdraw}
            </summary>
            <form action={withdraw} className="flex flex-col gap-2 pb-1">
              <p className="text-sm leading-relaxed">{m.withdrawExplain}</p>
              <button
                type="submit"
                className="flex min-h-12 items-center justify-center self-start rounded-full border-2 border-ink px-5 text-[15px] font-extrabold"
              >
                {m.withdrawConfirm}
              </button>
            </form>
          </details>
        )}
      </Disclosure>
    </div>
  );
}
