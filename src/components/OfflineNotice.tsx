"use client";

import { useSyncExternalStore } from "react";
import { say } from "@/i18n";
import { formatDate } from "@/lib/format";

function subscribe(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

/** Says plainly when the page is the copy saved on this phone because there's no connection. */
export function OfflineNotice({ savedAt, text }: { savedAt: string; text: string }) {
  const offline = useSyncExternalStore(
    subscribe,
    () => !navigator.onLine,
    () => false,
  );
  if (!offline) return null;
  return (
    <p
      role="status"
      className="mx-4 mt-3 rounded-[18px] bg-lemon px-4 py-3 text-sm leading-snug font-semibold"
    >
      {say(text, { date: formatDate(savedAt) })}
    </p>
  );
}
