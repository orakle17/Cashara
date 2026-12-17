"use client";

import { useActionState } from "react";
import type { LaunchItemState } from "./actions";

type Action = (prev: LaunchItemState, form: FormData) => Promise<LaunchItemState>;

export function TickForm({ action }: { action: Action }) {
  const [state, formAction, pending] = useActionState<LaunchItemState, FormData>(action, {});
  return (
    <details>
      <summary className="flex min-h-11 cursor-pointer list-none items-center text-sm font-extrabold text-brand-text [&::-webkit-details-marker]:hidden">
        Tick this off
      </summary>
      <form action={formAction} className="flex flex-col gap-2 pb-1">
        <label className="flex flex-col gap-1 text-xs font-extrabold">
          Who confirmed it, and how?
          <input
            name="note"
            maxLength={500}
            placeholder="For example: lawyer's email of 3 March"
            className="min-h-11 rounded-xl bg-page px-3 text-sm font-semibold"
          />
        </label>
        {state.error && (
          <span role="alert" className="text-xs font-semibold text-[#a13b00]">
            {state.error}
          </span>
        )}
        <button
          type="submit"
          disabled={pending}
          className="flex min-h-11 items-center justify-center self-start rounded-full bg-brand px-4 text-sm font-extrabold text-ink disabled:opacity-70"
        >
          Confirmed: tick it
        </button>
      </form>
    </details>
  );
}

export function UntickForm({ action }: { action: Action }) {
  const [state, formAction, pending] = useActionState<LaunchItemState, FormData>(action, {});
  return (
    <form action={formAction}>
      {state.error && (
        <span role="alert" className="text-xs font-semibold text-[#a13b00]">
          {state.error}
        </span>
      )}
      <button
        type="submit"
        disabled={pending}
        className="flex min-h-11 items-center text-sm font-extrabold text-muted-strong"
      >
        Untick
      </button>
    </form>
  );
}
