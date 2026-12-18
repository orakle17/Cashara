/** The score road on the Tips screen: Low → Fair → Good → Great (EXAMPLE bands until CRC confirms). */
import { SCORE_BANDS, type ScoreBand } from "@/domain/credit";
import { say } from "@/i18n";
import { en, type Messages } from "@/i18n/en";

export interface Stage {
  band: ScoreBand;
  label: string;
  range: string;
  kind: "passed" | "current" | "ahead";
  title: string;
  text: string;
}

export function scoreStages(
  score: number | null,
  m: Messages["stages"] = en.stages,
  bands: Messages["report"]["bands"] = en.report.bands,
): Stage[] {
  const currentIndex =
    score === null ? -1 : SCORE_BANDS.findIndex((b) => score >= b.from && score <= b.to);
  return SCORE_BANDS.map((b, i) => {
    const kind: Stage["kind"] =
      i < currentIndex ? "passed" : i === currentIndex ? "current" : "ahead";
    const label = bands[b.band];
    const range = say(m.range, { from: b.from, to: b.to });
    const away = score === null ? null : b.from - score;
    const title =
      kind === "current" && score !== null
        ? say(m.here, { band: label, score })
        : kind === "ahead" && away !== null
          ? say(m.away, { band: label, n: away })
          : label;
    const text =
      score === null
        ? m.noScore
        : kind === "passed"
          ? m.passed
          : kind === "current"
            ? m.current
            : m.ahead;
    return { band: b.band, label, range, kind, title, text };
  });
}
