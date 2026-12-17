import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { GOALS, isGoalCategory } from "@/domain/tips/goals";
import { requireUser } from "@/server/session";
import { makeGoal } from "../../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Make this your goal" };

type Props = { params: Promise<{ category: string }> };

/** From a "Not yet" offer: work towards it instead of applying now. */
export default async function GoalFromOfferPage({ params }: Props) {
  await requireUser();
  const { category } = await params;
  if (!isGoalCategory(category)) notFound();
  return (
    <main className="flex min-h-dvh flex-col gap-4 px-5 pt-10 pb-10">
      <h1 className="text-[30px] leading-[1.1] font-extrabold tracking-[-1px]">
        Work towards {GOALS[category].label.toLowerCase()}
      </h1>
      <p className="text-base leading-relaxed text-muted">
        We&apos;ll make this your goal. Your tips will then show what lenders usually look for, and
        how close you are.
      </p>
      <div className="grow" />
      <form action={makeGoal.bind(null, category)}>
        <SubmitButton pendingText="Saving…">Make this my goal</SubmitButton>
      </form>
      <Link
        href={`/offers/${category}`}
        className="flex min-h-11 items-center justify-center text-sm font-extrabold text-muted-strong"
      >
        Back to offers
      </Link>
    </main>
  );
}
