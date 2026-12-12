"use client";

import { useEffect } from "react";

/** Registers the service worker that shows the offline page when there's no connection. */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Without it the app still works online; there's nothing useful to tell the user.
    });
  }, []);
  return null;
}
