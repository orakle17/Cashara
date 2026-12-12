import { scoreFraction } from "@/domain/credit";

/** Full-circle score ring on the 300–850 scale. */
export function ScoreRing({ score, label = "CRC score" }: { score: number; label?: string }) {
  const fraction = scoreFraction(score);
  return (
    <div className="relative size-[196px]">
      <svg
        width="196"
        height="196"
        viewBox="0 0 200 200"
        role="img"
        aria-label={`Credit score ${score} out of 850`}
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
        <span className="text-xs font-semibold text-muted">{label}</span>
        <span className="text-[62px] leading-none font-extrabold tracking-[-3px]">{score}</span>
        <span className="text-[13px] font-semibold text-muted">out of 850</span>
      </div>
    </div>
  );
}
