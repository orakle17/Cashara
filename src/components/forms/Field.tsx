import type { InputHTMLAttributes } from "react";

/** A labelled input with an optional hint and a plain-language error, linked for screen readers. */
export function Field({
  id,
  label,
  hint,
  error,
  prefix,
  ...input
}: InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  prefix?: string;
}) {
  const describedBy =
    [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") ||
    undefined;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-[15px] font-extrabold">
        {label}
      </label>
      <div
        className={`flex h-[60px] items-center rounded-[18px] bg-page px-[18px] ${error ? "outline-2 outline-status-action" : ""}`}
      >
        {prefix && (
          <span className="mr-2 text-lg font-extrabold text-muted-strong" aria-hidden="true">
            {prefix}
          </span>
        )}
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className="h-full w-full min-w-0 bg-transparent text-lg font-extrabold tracking-wide text-ink outline-none placeholder:font-semibold placeholder:text-muted"
          {...input}
        />
      </div>
      {hint && (
        <span id={`${id}-hint`} className="text-[13px] leading-snug text-muted">
          {hint}
        </span>
      )}
      {error && (
        <span id={`${id}-error`} role="alert" className="text-sm font-semibold text-[#a13b00]">
          {error}
        </span>
      )}
    </div>
  );
}
