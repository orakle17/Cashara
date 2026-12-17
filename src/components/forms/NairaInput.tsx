"use client";

import { useState, type InputHTMLAttributes } from "react";

/** "180000" → "180,000" as people type. parseNaira on the server reads either. */
export function withCommas(value: string): string {
  const digits = value
    .replace(/[^\d]/g, "")
    .replace(/^0+(?=\d)/, "")
    .slice(0, 12);
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** A naira amount box that adds commas as you type. */
export function NairaInput({
  defaultValue,
  ...input
}: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "defaultValue"> & {
  defaultValue?: string;
}) {
  const [value, setValue] = useState(withCommas(defaultValue ?? ""));
  return (
    <input
      {...input}
      inputMode="numeric"
      autoComplete="off"
      value={value}
      onChange={(e) => setValue(withCommas(e.target.value))}
    />
  );
}
