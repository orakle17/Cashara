import Link from "next/link";
import { getMessages } from "@/server/i18n";
import { Icon } from "./Icon";

/** Sign-up screens: violet header with the step and headline, then a white sheet. */
export async function AuthShell({
  step,
  title,
  intro,
  backHref,
  children,
}: {
  step?: string;
  title: string;
  intro?: React.ReactNode;
  backHref?: string;
  children: React.ReactNode;
}) {
  const m = await getMessages();
  return (
    <div className="flex min-h-dvh flex-col bg-violet">
      <header className="flex flex-col gap-3.5 px-5 pt-2.5 pb-14 text-white">
        <div className="flex h-11 items-center justify-between">
          {backHref ? (
            <Link
              href={backHref}
              aria-label={m.common.back}
              className="-ml-1 flex size-11 items-center justify-center rounded-full bg-white/15"
            >
              <Icon name="back" size={22} strokeWidth={2.4} />
            </Link>
          ) : (
            <span />
          )}
          {step && (
            <span className="rounded-full bg-white px-3 py-1.5 text-[13px] font-extrabold text-ink">
              {step}
            </span>
          )}
        </div>
        <h1 className="max-w-[320px] text-[36px] leading-[1.05] font-extrabold tracking-[-1.4px]">
          {title}
        </h1>
        {intro && (
          <p className="max-w-[330px] text-[15px] leading-relaxed font-semibold text-[#eae6ff]">
            {intro}
          </p>
        )}
      </header>
      <main className="-mt-7 flex grow flex-col gap-4 rounded-t-[32px] bg-card px-5 pt-6 pb-8">
        {children}
      </main>
    </div>
  );
}
