"use client";

import { useEffect, useState } from "react";

/**
 * Calculator entries, kept on this phone only (localStorage) so nothing is lost if the page
 * reloads. Never sent to Cashara.
 */
export function useSavedFields(key: string, initial: Record<string, string>) {
  const [fields, setFields] = useState<Record<string, string>>(initial);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(key);
      if (saved) {
        const parsed = JSON.parse(saved) as unknown;
        if (parsed && typeof parsed === "object") {
          const clean = Object.fromEntries(
            Object.entries(parsed as Record<string, unknown>).filter(
              ([, v]) => typeof v === "string" && v.length <= 20,
            ),
          ) as Record<string, string>;
          // Reading saved entries after the first paint keeps server and phone pages the same.
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setFields({ ...initial, ...clean });
        }
      }
    } catch {
      // Storage switched off or full: the calculator still works, it just won't remember.
    }
    setLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(fields));
    } catch {
      // Nothing to do: see above.
    }
  }, [key, fields, loaded]);

  const set = (name: string, value: string) => setFields((f) => ({ ...f, [name]: value }));
  const clear = () => {
    setFields(initial);
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Nothing to do.
    }
  };
  return { fields, set, clear };
}
