"use client";

import { say } from "@/i18n";
import type { Messages } from "@/i18n/en";
import Link from "next/link";
import { useActionState } from "react";
import { Field } from "@/components/forms/Field";
import { FormAlert } from "@/components/forms/FormAlert";
import { SubmitButton } from "@/components/forms/SubmitButton";
import type { CheckState } from "@/app/offers/actions";

export function CheckForm({
  m,
  action,
  consentText,
  draftLabel,
  needsId,
  idLabel,
  partner,
  back,
  testBuild,
}: {
  m: Messages["offerPages"];
  action: (prev: CheckState, form: FormData) => Promise<CheckState>;
  consentText: string;
  draftLabel: string;
  needsId: boolean;
  idLabel: string;
  partner: string;
  back: string;
  testBuild: boolean;
}) {
  const [state, formAction] = useActionState<CheckState, FormData>(action, {});
  return (
    <form action={formAction} className="flex grow flex-col gap-4">
      <FormAlert message={state.error} />
      {needsId && (
        <div className="rounded-3xl bg-card p-4">
          <Field
            id="idNumber"
            name="idNumber"
            label={idLabel}
            inputMode="numeric"
            autoComplete="off"
            maxLength={15}
            hint={say(m.idHint, { partner })}
            error={state.idError}
          />
        </div>
      )}
      <section className="flex flex-col gap-1.5 rounded-[22px] bg-violet-light p-4">
        <p className="text-sm leading-relaxed">{consentText}</p>
        <p className="text-xs font-semibold text-muted">{draftLabel}</p>
      </section>
      {testBuild && (
        <p className="rounded-[18px] border-2 border-dashed border-violet bg-violet-light px-4 py-3 text-[13px] leading-snug">
          <strong>{m.checkTestBuild}</strong> {m.checkTestNote}
        </p>
      )}
      <div className="grow" />
      <SubmitButton pendingText={m.checking}>{m.agreeCheck}</SubmitButton>
      <p className="text-center text-[13px] text-muted">{m.agreeIt}</p>
      <Link
        href={back}
        className="flex min-h-11 items-center justify-center text-sm font-extrabold text-muted-strong"
      >
        {m.notNow}
      </Link>
    </form>
  );
}
