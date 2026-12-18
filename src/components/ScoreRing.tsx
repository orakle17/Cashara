import { scoreFraction } from "@/domain/credit";
import { say } from "@/i18n";
import { en, type Messages } from "@/i18n/en";

/** Full-circle score ring on the 300–850 scale. */
export function ScoreRing({
  score,
  label,
  m = en.home,
}: {
  score: number;
  label?: string;
  m?: Messages["home"];
}) {
  const fraction = scoreFraction(score);
  return (
    <div className="relative size-[196px]">
      <svg
        width="196"
        height="196"
        viewBox="0 0 200 200"
        role="img"
        aria-label={say(m.scoreAria, { score })}
      >
        <circle cx="100" cy="100" r="86" fill="none" stroke="#eeede8" strokeWidth="16" />
        <circle
          cx="100"
          cy="100"
          r="86"
          fill="none"
          stroke="#16d17a"
          strokeWidth="16"
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={`${fraction} 1`}
          transform="rotate(-90 100 100)"
        />
      </svg>
      <div
        className="absolute inset-0 flex flex-col items-center justify-center"
        aria-hidden="true"
      >
        <span className="text-xs font-semibold text-muted">{label ?? m.scoreLabel}</span>
        <span className="text-[62px] leading-none font-extrabold tracking-[-3px]">{score}</span>
        <span className="text-[13px] font-semibold text-muted">{m.outOf}</span>
      </div>
    </div>
  );
}
