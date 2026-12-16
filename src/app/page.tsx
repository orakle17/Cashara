import Link from "next/link";
import { redirect } from "next/navigation";
import { Illustration } from "@/components/Illustration";
import { Logo } from "@/components/Logo";
import { COMPANY_NAME } from "@/content/legal";
import { getSignedInUser } from "@/server/session";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

const PROMISES = [
  "See your credit report in plain words",
  "Get tips to improve it, step by step",
  "We never lend, and we never sell your data",
];

export default async function WelcomePage() {
  if (await getSignedInUser()) redirect("/home");
  return (
    <main className="flex min-h-dvh flex-col">
      <section className="relative overflow-hidden bg-mint px-5 pt-5 pb-8">
        <Logo />
        <div className="mt-6 flex items-end justify-between gap-2">
          <h1 className="max-w-[210px] pb-4 text-[34px] leading-[1.08] font-extrabold tracking-[-1.2px]">
            Your credit, in plain words
          </h1>
          <Illustration
            name="tips-climb"
            alt="A smiling woman climbing steps towards a green flag"
            width={140}
            height={187}
            priority
          />
        </div>
      </section>
      <section className="-mt-4 flex grow flex-col gap-5 rounded-t-[32px] bg-page px-5 pt-7 pb-8">
        <ul className="flex flex-col gap-3">
          {PROMISES.map((p) => (
            <li
              key={p}
              className="flex items-center gap-3 rounded-[20px] bg-card px-4 py-3.5 text-[15px] font-semibold"
            >
              <span
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-mint-light text-brand-text"
                aria-hidden="true"
              >
                ✓
              </span>
              {p}
            </li>
          ))}
        </ul>
        <div className="grow" />
        <Link
          href="/sign-in"
          className="flex min-h-[58px] items-center justify-center rounded-full bg-brand text-[17px] font-extrabold text-ink"
        >
          Get started
        </Link>
        <Link
          href="/examples"
          className="flex min-h-[52px] items-center justify-center rounded-full bg-card text-[15px] font-extrabold text-ink"
        >
          See an example first
        </Link>
        <p className="text-center text-[13px] leading-relaxed text-muted">
          <Link href="/privacy" className="font-extrabold text-violet-text underline">
            Privacy notice
          </Link>{" "}
          · Cashara is run by {COMPANY_NAME}
        </p>
      </section>
    </main>
  );
}
