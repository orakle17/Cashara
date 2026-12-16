"use client";

import { useActionState } from "react";
import { Field } from "@/components/forms/Field";
import { FormAlert } from "@/components/forms/FormAlert";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { requestCode, type PhoneState } from "./actions";

export function PhoneForm() {
  const [state, action] = useActionState<PhoneState, FormData>(requestCode, { phone: "" });
  return (
    <form action={action} className="flex grow flex-col gap-4" noValidate>
      <FormAlert message={state.error} />
      <Field
        id="phone"
        name="phone"
        label="Your phone number"
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        placeholder="0803 123 4567"
        defaultValue={state.phone}
        hint="We'll text you a 6-digit code."
        required
      />
      <div className="grow" />
      <SubmitButton pendingText="Sending your code…">Text me a code</SubmitButton>
    </form>
  );
}
