import Link from "next/link";
import { say } from "@/i18n";
import { getMessages } from "@/server/i18n";
import type { TipView } from "@/server/tips";

const CARD_TINTS = ["bg-mint", "bg-lilac", "bg-lemon"] as const;

/** Home's "Your next moves": the top tips as swipeable cards, each opening on Tips. */
export async function NextMoves({ tips, tipsHref }: { tips: TipView[]; tipsHref: string }) {
  const m = (await getMessages()).home;
  const active = tips.filter((t) => t.state !== "done").slice(0, 3);
  if (!active.length) return null;
  return (
    <section className="-mr-4 flex flex-col gap-3" aria-labelledby="moves-heading">
      <div className="flex items-baseline justify-between pr-5 pl-1">
        <h2 id="moves-heading" className="text-xl font-extrabold tracking-[-0.3px]">
          {m.nextMoves}
        </h2>
        <Link href={tipsHref} className="text-sm font-extrabold text-brand-text">
          {m.allTips}
        </Link>
      </div>
      <ul className="flex snap-x gap-3 overflow-x-auto pr-4 pb-1">
        {active.map((t, i) => (
          <li key={t.key} className="w-64 shrink-0 snap-start">
            <Link
              href={`${tipsHref}#tip-${t.key.replace(/[^a-z0-9-]/gi, "-")}`}
              className={`flex h-full min-h-40 flex-col gap-2.5 rounded-[26px] p-[18px] text-ink ${CARD_TINTS[i % CARD_TINTS.length]}`}
            >
              {i === 0 && (
                <span className="self-start rounded-lg bg-violet px-2.5 py-1 text-xs font-extrabold text-white">
                  {m.biggestImpact}
                </span>
              )}
              <span className="text-lg leading-tight font-extrabold tracking-[-0.2px]">
                {t.title}
              </span>
              <span className="mt-auto text-[13px] font-semibold text-muted-strong">
                {t.progressTarget !== null
                  ? say(m.progress, { n: t.progressCurrent ?? 0, total: t.progressTarget })
                  : ""}
                {t.state === "in_progress" ? m.inProgress : m.toDo}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
