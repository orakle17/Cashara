"use client";

import { Field } from "@/components/forms/Field";
import { withCommas } from "@/components/forms/NairaInput";

/** A calculator box: naira amounts get commas as you type; months and rates are plain numbers. */
export function CalcField({
  name,
  label,
  kind,
  value,
  onChange,
  error,
  hint,
}: {
  name: string;
  label: string;
  kind: "naira" | "months" | "rate";
  value: string;
  onChange: (name: string, value: string) => void;
  error?: string;
  hint?: string;
}) {
  return (
    <Field
      id={`calc-${name}`}
      name={name}
      label={label}
      hint={hint}
      error={error}
      prefix={kind === "naira" ? "₦" : undefined}
      inputMode={kind === "rate" ? "decimal" : "numeric"}
      autoComplete="off"
      placeholder={kind === "months" ? "e.g. 6" : kind === "rate" ? "e.g. 5" : undefined}
      value={value}
      onChange={(e) => {
        const v = e.target.value;
        onChange(
          name,
          kind === "naira"
            ? withCommas(v)
            : kind === "months"
              ? v.replace(/[^\d]/g, "").slice(0, 3)
              : v.replace(/[^\d.]/g, "").slice(0, 7),
        );
      }}
    />
  );
}

/** Errors only for boxes someone has typed in, so empty boxes aren't shouted at. */
export function shownErrors(
  fields: Record<string, string>,
  errors: Record<string, string>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(errors).filter(([k]) => (fields[k] ?? "").trim() !== ""),
  );
}
