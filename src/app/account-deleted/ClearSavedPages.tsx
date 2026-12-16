"use client";

import { useEffect } from "react";
import { SAVED_PAGES_CACHE } from "@/lib/offline";

/** Makes sure no saved copy of Home or Report stays on this phone. */
export function ClearSavedPages() {
  useEffect(() => {
    if ("caches" in window) caches.delete(SAVED_PAGES_CACHE).catch(() => false);
  }, []);
  return null;
}
