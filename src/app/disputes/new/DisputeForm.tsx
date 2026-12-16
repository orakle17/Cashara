"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/forms/FormAlert";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { NOTE_MAX, type DisputeReason } from "@/domain/disputes/reasons";
import type { DisputeFormState } from "../actions";

export function DisputeForm({
  action,
  reasons,
  idName,
  consentText,
  draftLabel,
  testBuild,
}: {
  action: (prev: DisputeFormState, form: FormData) => Promise<DisputeFormState>;
  reasons: Array<{ value: DisputeReason; label: string }>;
  idName: string;
  consentText: string;
  draftLabel: string;
  testBuild: boolean;
}) {
  const [state, formAction] = useActionState<DisputeFormState, FormData>(action, {});
  const errors = state.errors ?? {};
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <FormAlert message={state.error} />
      <fieldset
        className="flex flex-col gap-2"
        aria-describedby={errors.reason ? "reason-error" : undefined}
      >
        <legend className="mb-2 text-[15px] font-extrabold">What&apos;s wrong?</legend>
        {reasons.map((r) => (
          <label
            key={r.value}
            className="flex min-h-14 cursor-pointer items-center gap-3 rounded-[18px] border-2 border-transparent bg-card px-4 py-3 has-[:checked]:border-ink has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-violet"
          >
            <input
              type="radio"
              name="reason"
              value={r.value}
              defaultChecked={state.reason === r.value}
              className="size-5 shrink-0 accent-ink"
            />
            <span className="text-[15px] font-semibold">{r.label}</span>
          </label>
        ))}
        {errors.reason && (
          <span id="reason-error" role="alert" className="text-sm font-semibold text-[#a13b00]">
            {errors.reason}
          </span>
        )}
      </fieldset>
      <div className="flex flex-col gap-2">
        <label htmlFor="note" className="text-[15px] font-extrabold">
          Anything else CRC should know?{" "}
          <span className="font-semibold text-muted">(optional)</span>
        </label>
        <textarea
          id="note"
          name="note"
          rows={4}
          maxLength={NOTE_MAX}
          defaultValue={state.note}
          aria-invalid={errors.note ? true : undefined}
          aria-describedby={`note-hint${errors.note ? " note-error" : ""}`}
          className={`rounded-[18px] bg-card p-4 text-base leading-relaxed outline-none focus-visible:outline-3 focus-visible:outline-violet ${errors.note ? "outline-2 outline-status-action" : ""}`}
        />
        <span id="note-hint" className="text-[13px] leading-snug text-muted">
          For example, &quot;I have never borrowed from this lender.&quot; Don&apos;t include your{" "}
          {idName}, card numbers or PINs.
        </span>
        {errors.note && (
          <span id="note-error" role="alert" className="text-sm font-semibold text-[#a13b00]">
            {errors.note}
          </span>
        )}
      </div>
      <section className="flex flex-col gap-1.5 rounded-[22px] bg-violet-light p-4">
        <p className="text-sm leading-relaxed">{consentText}</p>
        <p className="text-xs font-semibold text-muted">{draftLabel}</p>
      </section>
      {testBuild && (
        <p className="text-[13px] leading-relaxed text-muted">
          Test build: nothing is sent to CRC. The team sees your dispute in the test admin.
        </p>
      )}
      <SubmitButton pendingText="Sending…">Send my dispute</SubmitButton>
      <p className="text-center text-[13px] text-muted">
        Tapping Send means you agree to the words above.
      </p>
    </form>
  );
}
