"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/forms/FormAlert";
import { SubmitButton } from "@/components/forms/SubmitButton";
import type { PilotActionState } from "../actions";

function Done({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="status" className="rounded-[18px] bg-mint-light px-4 py-3 text-sm font-semibold">
      {message}
    </p>
  );
}

export function PublishPanel({
  iEntered,
  publish,
  sendBack,
}: {
  iEntered: boolean;
  publish: () => Promise<PilotActionState>;
  sendBack: (prev: PilotActionState, form: FormData) => Promise<PilotActionState>;
}) {
  const [published, publishAction] = useActionState<PilotActionState, FormData>(
    () => publish(),
    {},
  );
  const [returned, returnAction] = useActionState<PilotActionState, FormData>(sendBack, {});
  if (iEntered) {
    return (
      <p className="rounded-3xl bg-lemon p-4 text-sm leading-relaxed">
        You typed this one in, so a different team member must check it against the file and publish
        it.
      </p>
    );
  }
  return (
    <section className="flex flex-col gap-3 rounded-3xl bg-lilac p-4">
      <h2 className="text-[17px] font-extrabold">Check and publish</h2>
      <p className="text-sm leading-relaxed">
        Open the file and compare every figure below with it. Publish only if everything matches.
      </p>
      <FormAlert message={published.error ?? returned.error} />
      <Done message={published.done ?? returned.done} />
      <form action={publishAction}>
        <SubmitButton pendingText="Publishing…">Everything matches: publish</SubmitButton>
      </form>
      <form action={returnAction} className="flex flex-col gap-2">
        <label htmlFor="sendback" className="text-sm font-extrabold">
          Or send it back with a note <span className="font-semibold text-muted">(optional)</span>
        </label>
        <textarea
          id="sendback"
          name="message"
          rows={2}
          maxLength={600}
          className="rounded-2xl bg-card p-3 text-sm"
        />
        <button
          type="submit"
          className="flex min-h-12 items-center justify-center self-start rounded-full border-2 border-ink px-5 text-sm font-extrabold"
        >
          Send back to correct
        </button>
      </form>
    </section>
  );
}

export function ReturnForm({
  action,
}: {
  action: (prev: PilotActionState, form: FormData) => Promise<PilotActionState>;
}) {
  const [state, formAction] = useActionState<PilotActionState, FormData>(action, {});
  return (
    <details className="rounded-3xl bg-card px-4">
      <summary className="flex min-h-14 cursor-pointer list-none items-center text-[15px] font-extrabold [&::-webkit-details-marker]:hidden">
        The file can&apos;t be read? Ask for a new one
      </summary>
      <form action={formAction} className="flex flex-col gap-2 pb-4">
        <FormAlert message={state.error} />
        <Done message={state.done} />
        <label htmlFor="newfile" className="text-sm font-extrabold">
          Message to the person
        </label>
        <textarea
          id="newfile"
          name="message"
          rows={3}
          maxLength={600}
          aria-describedby="newfile-hint"
          className="rounded-2xl bg-page p-3 text-sm"
        />
        <span id="newfile-hint" className="text-xs text-muted">
          Say what&apos;s wrong and what to do, in plain words. For example: &quot;Page 2 is
          missing. Please upload all the pages.&quot;
        </span>
        <SubmitButton pendingText="Sending…">Ask for a new file</SubmitButton>
      </form>
    </details>
  );
}
