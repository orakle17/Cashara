import Link from "next/link";
import { ExampleBadge } from "@/components/ExampleBadge";
import { Icon } from "@/components/Icon";
import { Logo } from "@/components/Logo";
import { SAMPLE_USERS } from "@/server/sample-users";

const TINTS = { amaka: "bg-lilac", tunde: "bg-sky", ngozi: "bg-lemon" } as const;

export const metadata = { title: "Examples" };

export default function SampleUsersPage() {
  return (
    <main className="flex flex-col gap-6 px-5 pt-5 pb-10">
      <header className="flex h-12 items-center">
        <Logo />
      </header>

      <section className="flex flex-col items-start gap-3">
        <ExampleBadge>Example data</ExampleBadge>
        <h1 className="text-[32px] leading-[1.1] font-extrabold tracking-[-1px]">
          Pick a sample person
        </h1>
        <p className="text-base leading-relaxed text-muted">
          Cashara is still being built. Choose someone to see how the app explains their credit
          report. These people, lenders and numbers are examples, not real.
        </p>
      </section>

      <ul className="flex flex-col gap-3">
        {SAMPLE_USERS.map((user) => (
          <li key={user.slug}>
            <Link
              href={`/examples/${user.slug}`}
              className="flex min-h-[88px] items-center gap-4 rounded-3xl bg-card p-4 text-ink"
            >
              <span
                className={`flex size-12 shrink-0 items-center justify-center rounded-full text-lg font-extrabold ${TINTS[user.slug]}`}
                aria-hidden="true"
              >
                {user.firstName[0]}
              </span>
              <span className="flex grow flex-col gap-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-[17px] font-extrabold">{user.firstName}</span>
                  <span className="rounded-lg bg-page px-2 py-0.5 text-xs font-extrabold">
                    {user.caseLabel}
                  </span>
                </span>
                <span className="text-sm leading-snug text-muted">{user.description}</span>
              </span>
              <Icon name="chevron" size={20} className="shrink-0" />
            </Link>
          </li>
        ))}
      </ul>

      <p className="text-[13px] leading-relaxed text-muted">
        Milestone 1 preview. Every outside service (SMS, identity check, credit bureau, partners and
        payments) is a mock. Nothing here is a real credit report.
      </p>
    </main>
  );
}
