import Link from "next/link";
import { parseGuide, type Inline } from "@/domain/guides/format";

function Parts({ parts, newSite }: { parts: Inline[]; newSite: string }) {
  return parts.map((p, i) => {
    if (p.kind === "bold") return <strong key={i}>{p.text}</strong>;
    if (p.kind === "link") {
      const cls = "font-extrabold text-brand-text underline underline-offset-2";
      return p.href.startsWith("/") ? (
        <Link key={i} href={p.href} prefetch={false} className={cls}>
          {p.text}
        </Link>
      ) : (
        <a key={i} href={p.href} target="_blank" rel="noopener noreferrer" className={cls}>
          {p.text}
          <span className="sr-only">{newSite}</span>
        </a>
      );
    }
    return <span key={i}>{p.text}</span>;
  });
}

/** A guide's text, built from the team's plain-text marks (never HTML). */
export function GuideBody({
  body,
  newSite = " (opens another website)",
}: {
  body: string;
  newSite?: string;
}) {
  return (
    <div className="flex flex-col gap-3 text-[16px] leading-relaxed text-[#2c2e36]">
      {parseGuide(body).map((b, i) => {
        if (b.kind === "heading")
          return (
            <h2 key={i} className="pt-2 text-xl font-extrabold tracking-[-0.3px] text-ink">
              {b.text}
            </h2>
          );
        if (b.kind === "list")
          return (
            <ul key={i} className="flex list-disc flex-col gap-1.5 pl-5 marker:text-brand-text">
              {b.items.map((item, j) => (
                <li key={j}>
                  <Parts parts={item} newSite={newSite} />
                </li>
              ))}
            </ul>
          );
        return (
          <p key={i}>
            <Parts parts={b.parts} newSite={newSite} />
          </p>
        );
      })}
    </div>
  );
}
