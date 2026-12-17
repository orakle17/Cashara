import type { Metadata } from "next";
import Link from "next/link";
import { ExampleBadge } from "@/components/ExampleBadge";

export const metadata: Metadata = { title: "Example lender" };

type Props = { searchParams: Promise<{ ref?: string; from?: string }> };

/**
 * Where example offers send people on test builds, in place of a real lender's website.
 * Nothing here is real.
 */
export default async function ExampleLenderPage({ searchParams }: Props) {
  const { ref, from } = await searchParams;
  const back = from && /^[a-z]+$/.test(from) ? `/examples/${from}/offers` : "/offers";
  return (
    <main className="flex min-h-dvh flex-col gap-4 px-5 pt-12 pb-10">
      <span className="self-start">
        <ExampleBadge>Example lender website</ExampleBadge>
      </span>
      <h1 className="text-[30px] leading-[1.1] font-extrabold tracking-[-1px]">
        This is where the lender&apos;s application would open
      </h1>
      <p className="text-base leading-relaxed text-muted">
        On a real offer, you&apos;d now be on the lender&apos;s own website, filling in their
        application. Cashara gave them only this reference:
      </p>
      <p className="rounded-2xl bg-card p-4 text-center text-xl font-extrabold tracking-wide">
        {ref && /^[A-Z0-9-]{1,20}$/.test(ref) ? ref : "EXAMPLE"}
      </p>
      <p className="text-sm leading-relaxed text-muted">
        When the lender tells us what happened, it shows under Offers, then Your applications. On
        this test build, the Cashara team can play the lender in admin.
      </p>
      <div className="grow" />
      <Link
        href={back}
        className="flex min-h-[58px] w-full items-center justify-center rounded-full bg-brand text-[17px] font-extrabold text-ink"
      >
        Back to Cashara
      </Link>
    </main>
  );
}
