import Link from "next/link";
import { getMessages } from "@/server/i18n";

export default async function NotFound() {
  const m = (await getMessages()).pages;
  return (
    <main className="flex min-h-dvh flex-col gap-4 px-5 pt-16 pb-10">
      <h1 className="text-[32px] leading-[1.1] font-extrabold tracking-[-1px]">
        {m.notFoundTitle}
      </h1>
      <p className="text-base leading-relaxed text-muted">{m.notFoundBody}</p>
      <Link
        href="/"
        className="mt-2 flex min-h-12 items-center justify-center rounded-full bg-brand text-[15px] font-extrabold text-ink"
      >
        {m.goToStart}
      </Link>
    </main>
  );
}
