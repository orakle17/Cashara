"use client";

import { useActionState } from "react";
import { Field } from "@/components/forms/Field";
import { FormAlert } from "@/components/forms/FormAlert";
import { SubmitButton } from "@/components/forms/SubmitButton";
import type { Messages } from "@/i18n/en";
import { requestCode, type PhoneState } from "./actions";

export function PhoneForm({ m }: { m: Messages["signIn"] }) {
  const [state, action] = useActionState<PhoneState, FormData>(requestCode, { phone: "" });
  return (
    <form action={action} className="flex grow flex-col gap-4" noValidate>
      <FormAlert message={state.error} />
      <Field
        id="phone"
        name="phone"
        label={m.phoneLabel}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        placeholder="0803 123 4567"
        defaultValue={state.phone}
        hint={m.phoneHint}
        required
      />
      <div className="grow" />
      <SubmitButton pendingText={m.sendingCode}>{m.sendCode}</SubmitButton>
    </form>
  );
}
