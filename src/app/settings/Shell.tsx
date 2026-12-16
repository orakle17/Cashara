import Link from "next/link";
import { Icon } from "@/components/Icon";

/** Settings screens: back button, title and a short plain intro. */
export function SettingsShell({
  back,
  backLabel,
  title,
  intro,
  children,
}: {
  back: string;
  backLabel: string;
  title: string;
  intro?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <main className="flex flex-col gap-4 px-5 pt-3 pb-12">
      <Link
        href={back}
        aria-label={backLabel}
        className="-ml-2 flex size-11 items-center justify-center rounded-full"
      >
        <Icon name="back" size={22} />
      </Link>
      <h1 className="text-[32px] leading-[1.1] font-extrabold tracking-[-1px]">{title}</h1>
      {intro && <p className="text-base leading-relaxed text-muted">{intro}</p>}
      {children}
    </main>
  );
}

export function LinkRow({
  href,
  title,
  sub,
  last,
  prefetch = false,
}: {
  href: string;
  title: string;
  sub?: string;
  last?: boolean;
  prefetch?: boolean;
}) {
  return (
    <Link
      href={href}
      prefetch={prefetch}
      className={`flex min-h-16 items-center gap-3 py-3 ${last ? "" : "border-b border-divider"}`}
    >
      <span className="flex grow flex-col">
        <span className="text-[15px] font-extrabold">{title}</span>
        {sub && <span className="text-[13px] leading-snug text-muted">{sub}</span>}
      </span>
      <Icon name="chevron" size={18} strokeWidth={2.4} />
    </Link>
  );
}
