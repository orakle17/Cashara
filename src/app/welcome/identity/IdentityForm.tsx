"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Field } from "@/components/forms/Field";
import { FormAlert } from "@/components/forms/FormAlert";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { say } from "@/i18n";
import type { Messages } from "@/i18n/en";
import type { IdentityNumberInfo } from "@/lib/identity-number";
import { completeIdentity, type IdentityState } from "../actions";

export function IdentityForm({
  m,
  privacyLabel,
  howToFind,
  id,
  consentText,
  draftLabel,
  mockHint,
}: {
  m: Messages["identity"];
  privacyLabel: string;
  howToFind: string;
  id: IdentityNumberInfo;
  consentText: string;
  draftLabel: string;
  mockHint?: string;
}) {
  const [state, action] = useActionState<IdentityState, FormData>(completeIdentity, {
    fullName: "",
  });
  const errors = state.errors ?? {};
  return (
    <form action={action} className="flex grow flex-col gap-4" noValidate>
      <FormAlert message={state.error} />
      <Field
        id="fullName"
        name="fullName"
        label={m.nameLabel}
        autoComplete="name"
        defaultValue={state.fullName}
        hint={say(m.nameHint, { id: id.short })}
        error={errors.fullName}
        required
      />
      <Field
        id="idNumber"
        name="idNumber"
        label={say(m.numberLabel, { id: id.short })}
        inputMode="numeric"
        autoComplete="off"
        maxLength={15}
        placeholder={m.numberPlaceholder}
        hint={howToFind}
        error={errors.idNumber}
        required
      />
      {mockHint && (
        <p className="rounded-[18px] border-2 border-dashed border-violet bg-violet-light px-4 py-3 text-[13px] leading-snug">
          <strong>{m.testBuild}</strong> {mockHint}
        </p>
      )}
      <Link
        href="#how-we-keep-it-safe"
        className="flex min-h-14 items-center gap-3 rounded-[18px] bg-page px-3.5 text-ink no-underline"
      >
        <span
          className="flex size-[34px] shrink-0 items-center justify-center rounded-full bg-mint text-brand-text"
          aria-hidden="true"
        >
          ✓
        </span>
        <span className="text-sm font-extrabold">{say(m.safeTitle, { id: id.short })}</span>
      </Link>
      <div className="flex flex-col gap-1">
        <label
          htmlFor="consent"
          className="flex cursor-pointer items-start gap-3 py-1 text-sm leading-relaxed"
        >
          <input
            id="consent"
            name="consent"
            type="checkbox"
            value="yes"
            aria-describedby={errors.consent ? "consent-error" : undefined}
            className="mt-0.5 size-6 shrink-0 accent-ink"
          />
          <span>
            {consentText}{" "}
            <Link href="/privacy" className="font-extrabold text-violet-text underline">
              {privacyLabel}
            </Link>
          </span>
        </label>
        <span className="pl-9 text-xs font-semibold text-muted">{draftLabel}</span>
        {errors.consent && (
          <span
            id="consent-error"
            role="alert"
            className="pl-9 text-sm font-semibold text-[#a13b00]"
          >
            {errors.consent}
          </span>
        )}
      </div>
      <div className="grow" />
      <SubmitButton pendingText={m.gettingReport}>{m.getReport}</SubmitButton>
    </form>
  );
}
