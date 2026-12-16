"use client";

import { useActionState, useState, useTransition } from "react";
import { Field } from "@/components/forms/Field";
import { FormAlert } from "@/components/forms/FormAlert";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { startAuthenticatorSetup, verifySecondStep, type TwoStepState } from "../actions";

export function TwoStepForm({ hasApp }: { hasApp: boolean }) {
  const [setup, setSetup] = useState<TwoStepState | null>(null);
  const [starting, startTransition] = useTransition();
  const [state, action] = useActionState<TwoStepState, FormData>(verifySecondStep, {});

  if (!hasApp && !setup?.factorId) {
    return (
      <div className="flex flex-col gap-4">
        <FormAlert message={setup?.error} />
        <button
          type="button"
          disabled={starting}
          onClick={() => startTransition(async () => setSetup(await startAuthenticatorSetup()))}
          className="flex min-h-[58px] w-full items-center justify-center rounded-full bg-brand px-6 text-[17px] font-extrabold text-ink disabled:opacity-70"
        >
          {starting ? "Please wait…" : "Set up my authenticator app"}
        </button>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4 rounded-3xl bg-card p-5">
      <FormAlert message={state.error} />
      {setup?.qrCode && (
        <section className="flex flex-col items-center gap-3 rounded-[22px] bg-page p-5 text-center">
          <p className="text-sm font-extrabold">Scan this with your authenticator app</p>
          {/* A data: URL from Supabase, so next/image isn't needed. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={setup.qrCode} alt="Set-up code to scan" width={200} height={200} />
          <p className="text-[13px] leading-snug text-muted">
            Can&apos;t scan? Type this key into the app instead:
          </p>
          <code className="rounded-xl bg-page px-3 py-2 text-sm font-semibold break-all">
            {setup.secret}
          </code>
        </section>
      )}
      <input type="hidden" name="factorId" value={setup?.factorId ?? ""} />
      <Field
        id="code"
        name="code"
        label="6-digit code"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={7}
        required
      />
      <SubmitButton pendingText="Checking…">Sign in</SubmitButton>
    </form>
  );
}
