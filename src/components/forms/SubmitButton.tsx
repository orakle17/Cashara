"use client";

import { useFormStatus } from "react-dom";

/** Main action button. Shows that something is happening on slow connections. */
export function SubmitButton({
  children,
  pendingText = "Please wait…",
}: {
  children: React.ReactNode;
  pendingText?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-disabled={pending}
      className="flex min-h-[58px] w-full items-center justify-center rounded-full bg-brand px-6 text-[17px] font-extrabold text-ink disabled:opacity-70"
    >
      {pending ? pendingText : children}
    </button>
  );
}
