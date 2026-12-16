/** The score road on the Tips screen: Low → Fair → Good → Great (EXAMPLE bands until CRC confirms). */
import { SCORE_BANDS, type ScoreBand } from "@/domain/credit";

export interface Stage {
  band: ScoreBand;
  label: string;
  range: string;
  kind: "passed" | "current" | "ahead";
  title: string;
  text: string;
}

export function scoreStages(score: number | null): Stage[] {
  const currentIndex =
    score === null ? -1 : SCORE_BANDS.findIndex((b) => score >= b.from && score <= b.to);
  return SCORE_BANDS.map((b, i) => {
    const kind: Stage["kind"] =
      i < currentIndex ? "passed" : i === currentIndex ? "current" : "ahead";
    const range = `${b.from} to ${b.to}`;
    const away = score === null ? null : b.from - score;
    const title =
      kind === "current"
        ? `${b.label}: you're here at ${score}`
        : kind === "ahead" && away !== null
          ? `${b.label}: ${away} points away`
          : b.label;
    const text =
      score === null
        ? "You'll get a score once you have a credit record. Your tips show how to start one."
        : kind === "passed"
          ? "You're past this stage. Keep paying on time so you stay above it."
          : kind === "current"
            ? "Some lenders offer small loans or phone plans at this stage. The lender always decides."
            : "Your next steps are the best way to move towards this stage, one step at a time.";
    return { band: b.band, label: b.label, range, kind, title, text };
  });
}
