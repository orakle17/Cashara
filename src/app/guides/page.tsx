import type { Metadata } from "next";
import Link from "next/link";
import { Icon, type IconName } from "@/components/Icon";
import { Illustration } from "@/components/Illustration";
import { BackLink } from "@/components/guides/BackLink";
import { say } from "@/i18n";
import { loadGuideList } from "@/server/guides";
import { getLocale, getMessages } from "@/server/i18n";
import { getSignedInUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";

// Guides are edited in admin, so always read the latest.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).guides.metaTitle };
}

export default async function GuidesPage() {
  const [user, locale, all] = await Promise.all([getSignedInUser(), getLocale(), getMessages()]);
  const m = all.guides;
  const topics = await loadGuideList(await createUserClient(), locale);
  const calculators: Array<{
    href: string;
    icon: IconName;
    title: string;
    sub: string;
    tint: string;
  }> = [
    {
      href: "/guides/loan-calculator",
      icon: "calculator",
      title: m.loanTitle,
      sub: m.loanSub,
      tint: "bg-lemon",
    },
    {
      href: "/guides/budget-calculator",
      icon: "wallet",
      title: m.budgetTitle,
      sub: m.budgetSub,
      tint: "bg-mint-light",
    },
  ];
  return (
    <main className="pb-12">
      <section className="relative min-h-[250px] overflow-hidden bg-sky px-5 pt-3 pb-16">
        <div className="absolute top-3 right-2">
          <Illustration name="guides-book" alt={m.illustrationAlt} priority />
        </div>
        <div className="relative">
          <BackLink href={user ? "/home" : "/"} label={all.common.back} />
        </div>
        <h1 className="relative mt-2 max-w-[200px] text-4xl leading-[1.1] font-extrabold tracking-[-1.2px]">
          {m.title}
        </h1>
        <p className="relative mt-2 max-w-[190px] text-[15px] leading-relaxed text-[#21405f]">
          {m.intro}
        </p>
      </section>

      <div className="relative mx-4 -mt-11 flex flex-col gap-5">
        <section aria-labelledby="calc-heading" className="rounded-[28px] bg-card p-4">
          <h2 id="calc-heading" className="mb-3 text-[17px] font-extrabold">
            {m.calculators}
          </h2>
          <div className="grid grid-cols-2 gap-2.5">
            {calculators.map((c) => (
              <Link
                key={c.href}
                href={c.href}
                prefetch={false}
                className={`flex min-h-[116px] flex-col justify-between gap-2 rounded-[22px] p-3.5 text-ink ${c.tint}`}
              >
                <span className="flex size-10 items-center justify-center rounded-full bg-card">
                  <Icon name={c.icon} size={22} />
                </span>
                <span className="flex flex-col">
                  <span className="text-[15px] font-extrabold">{c.title}</span>
                  <span className="text-[13px] leading-snug text-[#3a3d47]">{c.sub}</span>
                </span>
              </Link>
            ))}
          </div>
          <p className="mt-3 text-[13px] leading-relaxed text-muted">{m.staysOnPhone}</p>
        </section>

        {topics.length === 0 ? (
          <p className="rounded-3xl bg-card p-5 text-sm leading-relaxed text-muted">
            {m.couldntLoad}
          </p>
        ) : (
          topics.map((t) => (
            <section
              key={t.topic}
              aria-labelledby={`topic-${t.topic}`}
              className="flex flex-col gap-2.5"
            >
              <h2 id={`topic-${t.topic}`} className="px-1 text-xl font-extrabold tracking-[-0.3px]">
                {m.topics[t.topic]}
              </h2>
              <ul className="rounded-3xl bg-card px-4">
                {t.guides.map((g, i) => (
                  <li
                    key={g.slug}
                    className={i < t.guides.length - 1 ? "border-b border-divider" : ""}
                  >
                    <Link
                      href={`/guides/${g.slug}`}
                      prefetch={false}
                      className="flex min-h-16 items-center gap-3 py-3.5 text-ink"
                    >
                      <span
                        aria-hidden="true"
                        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sky"
                      >
                        <Icon name="book" size={20} />
                      </span>
                      <span className="flex grow flex-col gap-0.5">
                        <span className="text-[15px] font-extrabold">{g.title}</span>
                        <span className="text-[13px] leading-snug text-muted">{g.summary}</span>
                        <span className="text-xs font-semibold text-muted">
                          {say(m.minRead, { n: g.minutes })}
                        </span>
                      </span>
                      <Icon name="chevron" size={18} strokeWidth={2.4} />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </main>
  );
}
