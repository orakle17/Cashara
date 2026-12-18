"use client";

import { useActionState } from "react";
import { Field } from "@/components/forms/Field";
import { FormAlert } from "@/components/forms/FormAlert";
import { SubmitButton } from "@/components/forms/SubmitButton";
import type { Messages } from "@/i18n/en";
import { resendCode, verifyCode, type CodeState } from "../actions";

export function CodeForm({ m }: { m: Messages["signIn"] }) {
  const [state, action] = useActionState<CodeState, FormData>(verifyCode, {});
  const [resent, resend, resending] = useActionState<CodeState>(resendCode, {});
  return (
    <>
      <form action={action} className="flex flex-col gap-4" noValidate>
        <FormAlert message={state.error ?? resent.error} />
        {resent.notice && !state.error && (
          <p
            role="status"
            className="rounded-[18px] bg-mint-light px-4 py-3 text-[15px] font-semibold text-brand-deep"
          >
            {resent.notice}
          </p>
        )}
        <Field
          id="code"
          name="code"
          label={m.codeLabel}
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={6}
          placeholder="_ _ _ _ _ _"
          required
        />
        <SubmitButton pendingText={m.checking}>{m.codeContinue}</SubmitButton>
      </form>
      <form action={resend}>
        <button
          type="submit"
          disabled={resending}
          className="flex min-h-12 w-full items-center justify-center text-[15px] font-extrabold text-violet-text disabled:opacity-60"
        >
          {resending ? m.sending : m.resend}
        </button>
      </form>
    </>
  );
}
