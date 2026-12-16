"use client";

import { useActionState } from "react";
import { Field } from "@/components/forms/Field";
import { FormAlert } from "@/components/forms/FormAlert";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { staffSignIn, type StaffSignInState } from "../actions";

export function SignInForm() {
  const [state, action] = useActionState<StaffSignInState, FormData>(staffSignIn, { email: "" });
  return (
    <form action={action} className="flex flex-col gap-4 rounded-3xl bg-card p-5">
      <FormAlert message={state.error} />
      <Field
        id="email"
        name="email"
        type="email"
        label="Work email"
        autoComplete="username"
        defaultValue={state.email}
        required
      />
      <Field
        id="password"
        name="password"
        type="password"
        label="Password"
        autoComplete="current-password"
        required
      />
      <SubmitButton pendingText="Signing in…">Next</SubmitButton>
    </form>
  );
}
