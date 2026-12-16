"use client";

import { useActionState } from "react";
import { Field } from "@/components/forms/Field";
import { FormAlert } from "@/components/forms/FormAlert";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { SAVED_PAGES_CACHE } from "@/lib/offline";
import {
  confirmDeletion,
  resendDeletionCode,
  sendDeletionCode,
  type DeleteState,
} from "../actions";

export function SendCodeForm() {
  const [state, action] = useActionState<DeleteState, FormData>(() => sendDeletionCode(), {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <FormAlert message={state.error} />
      <p className="text-sm leading-relaxed">
        To check it&apos;s really you, we&apos;ll text a code to your phone.
      </p>
      <SubmitButton pendingText="Sending…">Text me a code</SubmitButton>
    </form>
  );
}

export function ConfirmDeleteForm() {
  const [state, action] = useActionState<DeleteState, FormData>(async (prev, form) => {
    // Clear this phone's saved copy of Home and Report first; the action signs out.
    if ("caches" in window) await caches.delete(SAVED_PAGES_CACHE).catch(() => false);
    return confirmDeletion(prev, form);
  }, {});
  const [resent, resend] = useActionState<DeleteState, FormData>(() => resendDeletionCode(), {});
  return (
    <div className="flex flex-col gap-3">
      <form action={action} className="flex flex-col gap-4">
        <FormAlert message={state.error ?? resent.error} />
        {resent.notice && (
          <p role="status" className="text-sm font-semibold text-brand-text">
            {resent.notice}
          </p>
        )}
        <Field
          id="code"
          name="code"
          label="6-digit code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={7}
          required
        />
        <button
          type="submit"
          className="flex min-h-[58px] w-full items-center justify-center rounded-full bg-[#b3360b] px-6 text-[17px] font-extrabold text-white"
        >
          Delete my account for good
        </button>
      </form>
      <form action={resend}>
        <button
          type="submit"
          className="flex min-h-11 w-full items-center justify-center text-sm font-extrabold text-brand-text"
        >
          Send a new code
        </button>
      </form>
    </div>
  );
}
