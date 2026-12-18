"use client";

import { useActionState, useState } from "react";
import type { FeedbackState } from "@/app/tips/actions";
import type { Messages } from "@/i18n/en";

/** "This isn't right" on a tip: one tap opens an optional note, then sends it. */
export function TipFeedback({
  action,
  m,
}: {
  m: Messages["tipsScreen"];
  /** Bound server action for this tip, or null on example pages (nothing is saved). */
  action: ((prev: FeedbackState, form: FormData) => Promise<FeedbackState>) | null;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<FeedbackState, FormData>(
    action ?? (async () => ({ sent: true })),
    {},
  );
  if (state.sent) {
    return (
      <p role="status" className="text-[13px] font-semibold text-brand-text">
        {action ? m.feedbackThanks : m.feedbackExample}
      </p>
    );
  }
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex min-h-11 items-center self-start text-[13px] font-extrabold text-violet-text"
      >
        {m.feedbackOpen}
      </button>
    );
  }
  return (
    <form action={formAction} className="flex flex-col gap-2">
      <label className="text-[13px] font-extrabold" htmlFor="tip-note">
        {m.feedbackLabel}
      </label>
      <textarea
        id="tip-note"
        name="note"
        maxLength={500}
        rows={2}
        className="rounded-2xl bg-page p-3 text-sm outline-none focus:outline-2 focus:outline-violet"
        placeholder={m.feedbackPlaceholder}
      />
      {state.error && (
        <p role="alert" className="text-sm font-semibold text-[#a13b00]">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="flex min-h-11 items-center justify-center self-start rounded-full bg-ink px-5 text-sm font-extrabold text-white disabled:opacity-60"
      >
        {pending ? m.feedbackSending : m.feedbackSend}
      </button>
    </form>
  );
}
