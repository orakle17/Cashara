"use client";

import { useActionState, useState } from "react";
import { FormAlert } from "@/components/forms/FormAlert";
import { SubmitButton } from "@/components/forms/SubmitButton";
import type { UpdateState } from "../actions";

type Action = (prev: UpdateState, form: FormData) => Promise<UpdateState>;

function Done({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="status" className="rounded-[18px] bg-mint-light px-4 py-3 text-sm font-semibold">
      {message}
    </p>
  );
}

export function UpdateForm({
  action,
  steps,
  showReference,
  mockBureau,
}: {
  action: Action;
  steps: Array<{ value: string; label: string }>;
  showReference: boolean;
  mockBureau: boolean;
}) {
  const [state, formAction] = useActionState<UpdateState, FormData>(action, {});
  return (
    <form action={formAction} className="flex flex-col gap-3">
      <FormAlert message={state.error} />
      <Done message={state.done} />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-extrabold">Next step</legend>
        {[{ value: "same", label: "Keep the current step" }, ...steps].map((s) => (
          <label
            key={s.value}
            className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl bg-page px-3 has-[:checked]:outline-2 has-[:checked]:outline-ink"
          >
            <input
              type="radio"
              name="status"
              value={s.value}
              defaultChecked={s.value === "same"}
              className="size-5 accent-ink"
            />
            <span className="text-sm font-semibold">{s.label}</span>
          </label>
        ))}
      </fieldset>
      <label htmlFor="message" className="text-sm font-extrabold">
        Message to the person <span className="font-semibold text-muted">(optional)</span>
      </label>
      <textarea
        id="message"
        name="message"
        rows={3}
        maxLength={600}
        aria-describedby="message-hint"
        className="rounded-2xl bg-page p-3 text-sm"
      />
      <span id="message-hint" className="text-xs text-muted">
        They see this in the app, next to the step. Use plain words. Never promise a result.
      </span>
      {showReference && (
        <>
          <label htmlFor="reference" className="text-sm font-extrabold">
            CRC reference <span className="font-semibold text-muted">(optional)</span>
          </label>
          <input
            id="reference"
            name="reference"
            maxLength={80}
            aria-describedby="reference-hint"
            className="min-h-12 rounded-2xl bg-page px-3 text-sm"
          />
          <span id="reference-hint" className="text-xs text-muted">
            {mockBureau
              ? "Test build: sending uses the bureau mock, which makes up an EXAMPLE reference if you leave this empty."
              : "Leave empty to use the reference CRC sends back."}
          </span>
        </>
      )}
      <SubmitButton pendingText="Saving…">Save</SubmitButton>
    </form>
  );
}

export function NoteForm({ action }: { action: Action }) {
  const [state, formAction] = useActionState<UpdateState, FormData>(action, {});
  return (
    <form action={formAction} className="flex flex-col gap-2 pt-1">
      <FormAlert message={state.error} />
      <Done message={state.done} />
      <label htmlFor="note" className="text-sm font-extrabold">
        Add a note
      </label>
      <textarea
        id="note"
        name="note"
        rows={3}
        maxLength={2000}
        className="rounded-2xl bg-page p-3 text-sm"
      />
      <SubmitButton pendingText="Saving…">Save note</SubmitButton>
    </form>
  );
}

export function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() =>
        navigator.clipboard
          ?.writeText(text)
          .then(() => setCopied(true))
          .catch(() => setCopied(false))
      }
      className="flex min-h-12 items-center justify-center self-start rounded-full border-2 border-ink px-5 text-sm font-extrabold"
    >
      {copied ? "Copied" : "Copy letter"}
    </button>
  );
}
