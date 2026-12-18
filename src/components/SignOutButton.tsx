"use client";

import { SAVED_PAGES_CACHE } from "@/lib/offline";

/** Signs out, first deleting the copy of Home and Report saved on this phone for offline use. */
export function SignOutButton({
  action,
  label = "Sign out",
}: {
  action: () => Promise<void>;
  label?: string;
}) {
  return (
    <form
      action={async () => {
        if ("caches" in window) await caches.delete(SAVED_PAGES_CACHE).catch(() => false);
        await action();
      }}
    >
      <button
        type="submit"
        className="flex min-h-11 items-center px-1 text-[15px] font-extrabold text-brand-text"
      >
        {label}
      </button>
    </form>
  );
}
