import type { Metadata } from "next";
import Link from "next/link";
import { Icon, type IconName } from "@/components/Icon";
import { Illustration } from "@/components/Illustration";
import { BackLink } from "@/components/guides/BackLink";
import { loadGuideList } from "@/server/guides";
import { getSignedInUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";

// Guides are edited in admin, so always read the latest.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Money guides" };

const CALCULATORS: Array<{
  href: string;
  icon: IconName;
  title: string;
  sub: string;
  tint: string;
}> = [
  {
    href: "/guides/loan-calculator",
    icon: "calculator",
    title: "Loan cost",
    sub: "See the total you'll pay",
    tint: "bg-lemon",
  },
  {
    href: "/guides/budget-calculator",
    icon: "wallet",
    title: "Monthly budget",
    sub: "See what's left each month",
    tint: "bg-mint-light",
  },
];

export default async function GuidesPage() {
  const [user, topics] = await Promise.all([
    getSignedInUser(),
    createUserClient().then(loadGuideList),
  ]);
  return (
    <main className="pb-12">
      <section className="relative min-h-[250px] overflow-hidden bg-sky px-5 pt-3 pb-16">
        <div className="absolute top-3 right-2">
          <Illustration
            name="guides-book"
            alt="A man reading a book next to a calculator and coins"
            priority
          />
        </div>
        <div className="relative">
          <BackLink href={user ? "/home" : "/"} />
        </div>
        <h1 className="relative mt-2 max-w-[200px] text-4xl leading-[1.1] font-extrabold tracking-[-1.2px]">
          Money guides
        </h1>
        <p className="relative mt-2 max-w-[190px] text-[15px] leading-relaxed text-[#21405f]">
          Short reads in plain words, and calculators that do the sums.
        </p>
      </section>

      <div className="relative mx-4 -mt-11 flex flex-col gap-5">
        <section aria-labelledby="calc-heading" className="rounded-[28px] bg-card p-4">
          <h2 id="calc-heading" className="mb-3 text-[17px] font-extrabold">
            Calculators
          </h2>
          <div className="grid grid-cols-2 gap-2.5">
            {CALCULATORS.map((c) => (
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
          <p className="mt-3 text-[13px] leading-relaxed text-muted">
            What you type stays on this phone. It isn&apos;t sent to Cashara.
          </p>
        </section>

        {topics.length === 0 ? (
          <p className="rounded-3xl bg-card p-5 text-sm leading-relaxed text-muted">
            Guides couldn&apos;t load. Check your connection and try again.
          </p>
        ) : (
          topics.map((t) => (
            <section
              key={t.topic}
              aria-labelledby={`topic-${t.topic}`}
              className="flex flex-col gap-2.5"
            >
              <h2 id={`topic-${t.topic}`} className="px-1 text-xl font-extrabold tracking-[-0.3px]">
                {t.label}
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
                          {g.minutes} min read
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
