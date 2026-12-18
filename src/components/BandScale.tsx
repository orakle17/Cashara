import { SCORE_BANDS, type ScoreBand } from "@/domain/credit";
import { en, type Messages } from "@/i18n/en";

/** Low / Fair / Good / Great, with the current band highlighted. */
export function BandScale({
  current,
  labels = en.report.bands,
  aria = en.home.bandsAria,
}: {
  current: ScoreBand;
  labels?: Messages["report"]["bands"];
  aria?: string;
}) {
  return (
    <div className="flex w-full flex-col gap-1.5">
      <div className="grid grid-cols-4 gap-1" aria-hidden="true">
        {SCORE_BANDS.map((b) => (
          <div
            key={b.band}
            className={`h-2 rounded ${b.band === current ? "bg-brand" : "bg-track"}`}
          />
        ))}
      </div>
      <ul className="grid grid-cols-4 gap-1 text-center text-xs" aria-label={aria}>
        {SCORE_BANDS.map((b) => (
          <li
            key={b.band}
            className={b.band === current ? "font-extrabold text-ink" : "font-semibold text-muted"}
            aria-current={b.band === current ? "true" : undefined}
          >
            {labels[b.band]}
          </li>
        ))}
      </ul>
    </div>
  );
}
