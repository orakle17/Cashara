import Link from "next/link";
import { Icon } from "@/components/Icon";

/** A link to the money guides, for Home and Tips. */
export function GuidesCard() {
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
        <span className="text-[17px] font-extrabold">Money guides</span>
        <span className="text-sm leading-relaxed text-muted">
          Short reads and calculators for loans and your monthly budget.
        </span>
      </span>
      <Icon name="chevron" size={18} strokeWidth={2.4} />
    </Link>
  );
}
