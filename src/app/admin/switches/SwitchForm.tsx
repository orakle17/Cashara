"use client";

import { useActionState } from "react";
import type { SwitchState } from "./actions";

type Action = (prev: SwitchState, form: FormData) => Promise<SwitchState>;

/** "Switch on" / "Switch off", with the reason asked for first. */
export function SwitchForm({ action, on, id }: { action: Action; on: boolean; id: string }) {
  const [state, formAction, pending] = useActionState<SwitchState, FormData>(action, {});
  return (
    <details>
      <summary className="flex min-h-11 cursor-pointer list-none items-center text-sm font-extrabold text-brand-text [&::-webkit-details-marker]:hidden">
        {on ? "Switch on…" : "Switch off…"}
      </summary>
      <form action={formAction} className="flex flex-col gap-2 pb-1">
        <label htmlFor={id} className="flex flex-col gap-1 text-xs font-extrabold">
          Why? (kept in the history)
          <input
            id={id}
            name="reason"
            maxLength={200}
            required
            placeholder={
              on
                ? "For example: FundColony agreement signed 3 February"
                : "For example: paused while we fix a cost error"
            }
            className="min-h-11 rounded-xl bg-page px-3 text-sm font-semibold"
          />
        </label>
        {state.error && (
          <span role="alert" className="text-xs font-semibold text-[#a13b00]">
            {state.error}
          </span>
        )}
        {state.done && (
          <span role="status" className="text-xs font-semibold text-brand-text">
            {state.done}
          </span>
        )}
        <button
          type="submit"
          disabled={pending}
          className={`flex min-h-11 items-center justify-center self-start rounded-full px-4 text-sm font-extrabold disabled:opacity-70 ${on ? "bg-brand text-ink" : "border-2 border-ink"}`}
        >
          {on ? "Switch on" : "Switch off"}
        </button>
      </form>
    </details>
  );
}
