"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/forms/FormAlert";
import { SubmitButton } from "@/components/forms/SubmitButton";
import type { FormState } from "./actions";

type Action = (prev: FormState, form: FormData) => Promise<FormState>;

export type FieldSpec =
  | { kind: "text"; name: string; label: string; hint?: string; inputMode?: "numeric" | "decimal" }
  | { kind: "textarea"; name: string; label: string; hint?: string; rows?: number }
  | {
      kind: "select";
      name: string;
      label: string;
      options: ReadonlyArray<{ value: string; label: string }>;
    }
  | { kind: "check"; name: string; label: string }
  | { kind: "heading"; label: string; hint?: string };

/** A simple form for the team's partner and product screens, with errors under each field. */
export function AdminForm({
  action,
  fields,
  initial,
  submit,
  readOnly,
}: {
  action: Action;
  fields: FieldSpec[];
  initial: Record<string, string>;
  submit: string;
  readOnly: boolean;
}) {
  const [state, formAction] = useActionState<FormState, FormData>(action, {});
  const values = state.values ?? initial;
  const errors = state.errors ?? {};
  const input =
    "min-h-11 w-full rounded-xl bg-page px-3 text-sm font-semibold disabled:text-muted-strong";
  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-3xl bg-card p-4">
      <FormAlert message={state.error} />
      {fields.map((f, i) => {
        if (f.kind === "heading") {
          return (
            <div key={`h${i}`} className="flex flex-col pt-2">
              <h2 className="text-[17px] font-extrabold">{f.label}</h2>
              {f.hint && <p className="text-[13px] text-muted">{f.hint}</p>}
            </div>
          );
        }
        const err = errors[f.name];
        const id = `f-${f.name}`;
        if (f.kind === "check") {
          return (
            <label key={f.name} className="flex min-h-11 items-center gap-3 text-sm font-semibold">
              <input
                type="checkbox"
                name={f.name}
                defaultChecked={values[f.name] === "on"}
                disabled={readOnly}
                className="size-5 accent-ink"
              />
              {f.label}
              {err && (
                <span role="alert" className="text-xs font-semibold text-[#a13b00]">
                  {err}
                </span>
              )}
            </label>
          );
        }
        return (
          <label key={f.name} htmlFor={id} className="flex flex-col gap-1">
            <span className="text-xs font-extrabold">{f.label}</span>
            {f.kind === "select" ? (
              <select
                id={id}
                name={f.name}
                defaultValue={values[f.name] ?? ""}
                disabled={readOnly}
                className={input}
              >
                <option value="">Choose…</option>
                {f.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            ) : f.kind === "textarea" ? (
              <textarea
                id={id}
                name={f.name}
                rows={f.rows ?? 2}
                defaultValue={values[f.name] ?? ""}
                disabled={readOnly}
                className="rounded-xl bg-page p-3 text-sm"
              />
            ) : (
              <input
                id={id}
                name={f.name}
                inputMode={f.inputMode}
                defaultValue={values[f.name] ?? ""}
                disabled={readOnly}
                aria-invalid={err ? true : undefined}
                className={input}
              />
            )}
            {"hint" in f && f.hint && <span className="text-xs text-muted">{f.hint}</span>}
            {err && (
              <span role="alert" className="text-xs font-semibold text-[#a13b00]">
                {err}
              </span>
            )}
          </label>
        );
      })}
      {!readOnly && <SubmitButton pendingText="Saving…">{submit}</SubmitButton>}
    </form>
  );
}

export function HandoffForm({
  action,
  steps,
}: {
  action: Action;
  steps: Array<{ value: string; label: string }>;
}) {
  const [state, formAction] = useActionState<FormState, FormData>(action, {});
  return (
    <form action={formAction} className="flex flex-col gap-2 pt-2">
      <FormAlert message={state.error} />
      {state.done && (
        <p role="status" className="text-sm font-semibold text-brand-text">
          {state.done}
        </p>
      )}
      <label className="flex flex-col gap-1 text-xs font-extrabold">
        What the partner said
        <select name="status" className="min-h-11 rounded-xl bg-page px-3 text-sm font-semibold">
          <option value="">No change</option>
          {steps.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs font-extrabold">
        Partner&apos;s reference (optional)
        <input
          name="partner_reference"
          maxLength={80}
          className="min-h-11 rounded-xl bg-page px-3 text-sm"
        />
      </label>
      <label className="flex flex-col gap-1 text-xs font-extrabold">
        Fee paid to Cashara, ₦ (optional)
        <input
          name="fee"
          inputMode="numeric"
          className="min-h-11 rounded-xl bg-page px-3 text-sm"
        />
      </label>
      <SubmitButton pendingText="Saving…">Save</SubmitButton>
    </form>
  );
}

export function NotifyWaitlistForm({
  action,
}: {
  action: (prev: FormState) => Promise<FormState>;
}) {
  const [state, formAction] = useActionState<FormState, FormData>((prev) => action(prev), {});
  return (
    <form action={formAction} className="flex flex-col gap-2">
      <FormAlert message={state.error} />
      {state.done && (
        <p role="status" className="text-sm font-semibold text-brand-text">
          {state.done}
        </p>
      )}
      <SubmitButton pendingText="Telling everyone…">Tell everyone on the list</SubmitButton>
    </form>
  );
}
