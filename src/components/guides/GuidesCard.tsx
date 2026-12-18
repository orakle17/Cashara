import Link from "next/link";
import { Icon } from "@/components/Icon";
import { getMessages } from "@/server/i18n";

/** A link to the money guides, for Home and Tips. */
export async function GuidesCard() {
  const m = (await getMessages()).home;
  return (
    <Link
      href="/guides"
      prefetch={false}
      className="flex items-center gap-3.5 rounded-3xl bg-card p-[18px] text-ink"
    >
      <span
        aria-hidden="true"
        className="flex size-12 shrink-0 items-center justify-center rounded-full bg-sky"
      >
        <Icon name="book" size={24} />
      </span>
      <span className="flex grow flex-col gap-1">
        <span className="text-[17px] font-extrabold">{m.guidesTitle}</span>
        <span className="text-sm leading-relaxed text-muted">{m.guidesSub}</span>
      </span>
      <Icon name="chevron" size={18} strokeWidth={2.4} />
    </Link>
  );
}
