import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { findSampleUser } from "@/server/sample-users";

export const metadata: Metadata = { title: "Coming soon" };

const SCREENS: Record<string, { name: string; milestone: string }> = {
  report: { name: "Your credit report", milestone: "Milestone 3" },
  tips: { name: "Tips", milestone: "Milestone 4" },
  build: { name: "Build credit", milestone: "Milestone 10" },
  offers: { name: "Your offers", milestone: "Milestone 9" },
  notifications: { name: "Notifications", milestone: "Milestone 11" },
  disputes: { name: "Disputes", milestone: "Milestone 5" },
};

type Props = { searchParams: Promise<{ screen?: string; from?: string }> };

export default async function SoonPage({ searchParams }: Props) {
  const { screen, from } = await searchParams;
  const info = (screen && SCREENS[screen]) || {
    name: "This screen",
    milestone: "a later milestone",
  };
  const user = from ? findSampleUser(from) : undefined;
  const back = user ? `/examples/${user.slug}` : from === "me" ? "/home" : "/";

  return (
    <main className="flex min-h-dvh flex-col gap-4 px-5 pt-3 pb-10">
      <Link
        href={back}
        aria-label="Back"
        className="-ml-2 flex size-11 items-center justify-center rounded-full"
      >
        <Icon name="back" size={22} />
      </Link>
      <h1 className="text-[32px] leading-[1.1] font-extrabold tracking-[-1px]">
        {info.name} is on its way
      </h1>
      <p className="text-base leading-relaxed text-muted">
        We&apos;re building Cashara one step at a time. This screen arrives in {info.milestone}. You
        can see its design on the design canvas linked in the build spec.
      </p>
      <Link
        href={back}
        className="mt-2 flex min-h-12 items-center justify-center rounded-full bg-brand text-[15px] font-extrabold text-ink"
      >
        {user
          ? `Back to ${user.firstName}'s home`
          : from === "me"
            ? "Back to Home"
            : "Back to the start"}
      </Link>
    </main>
  );
}
