"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/forms/FormAlert";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { GOAL_CATEGORIES, GOALS, type GoalCategory } from "@/domain/tips/goals";
import { saveGoal, type GoalState } from "../tips/actions";

const TINTS: Record<GoalCategory, string> = {
  loans_rent: "bg-mint",
  phones_laptops: "bg-lilac",
  solar_power: "bg-lemon",
  cars: "bg-sky",
  homes: "bg-peach",
  business: "bg-mint-light",
};

export function GoalForm({ current }: { current: GoalCategory | null }) {
  const [state, action] = useActionState<GoalState, FormData>(saveGoal, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <FormAlert message={state.error} />
      <fieldset className="grid grid-cols-2 gap-2.5">
        <legend className="sr-only">Your goal</legend>
        {GOAL_CATEGORIES.map((g) => (
          <label
            key={g}
            className={`flex min-h-24 cursor-pointer flex-col justify-between rounded-[22px] border-[3px] border-transparent p-3.5 has-[:checked]:border-ink has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-violet ${TINTS[g]}`}
          >
            <input
              type="radio"
              name="goal"
              value={g}
              defaultChecked={g === current}
              className="sr-only"
            />
            <span className="text-[15px] leading-tight font-extrabold">{GOALS[g].label}</span>
            <span className="text-xs font-semibold text-muted-strong">
              {GOALS[g].monthsNeeded
                ? `Usually ${GOALS[g].monthsNeeded} months on time`
                : "No record needed"}
            </span>
          </label>
        ))}
      </fieldset>
      <p className="text-[13px] leading-relaxed text-muted">
        What each goal needs is an example for now. Real lenders&apos; rules come when they join
        Cashara.
      </p>
      <SubmitButton pendingText="Saving…">Save my goal</SubmitButton>
    </form>
  );
}
