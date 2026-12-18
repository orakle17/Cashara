import type { Metadata } from "next";
import { say } from "@/i18n";
import { getMessages } from "@/server/i18n";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { isGoalCategory } from "@/domain/tips/goals";
import { requireUser } from "@/server/session";
import { makeGoal } from "../../actions";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).offerPages.goalMeta };
}

type Props = { params: Promise<{ category: string }> };

/** From a "Not yet" offer: work towards it instead of applying now. */
export default async function GoalFromOfferPage({ params }: Props) {
  await requireUser();
  const { category } = await params;
  if (!isGoalCategory(category)) notFound();
  const all = await getMessages();
  const m = all.offerPages;
  return (
    <main className="flex min-h-dvh flex-col gap-4 px-5 pt-10 pb-10">
      <h1 className="text-[30px] leading-[1.1] font-extrabold tracking-[-1px]">
        {say(m.goalTitle, { goal: all.goals[category].label.toLowerCase() })}
      </h1>
      <p className="text-base leading-relaxed text-muted">{m.goalIntro}</p>
      <div className="grow" />
      <form action={makeGoal.bind(null, category)}>
        <SubmitButton pendingText={m.saving}>{m.makeGoal}</SubmitButton>
      </form>
      <Link
        href={`/offers/${category}`}
        className="flex min-h-11 items-center justify-center text-sm font-extrabold text-muted-strong"
      >
        {m.backToOffers}
      </Link>
    </main>
  );
}
