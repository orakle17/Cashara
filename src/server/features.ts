import "server-only";
import { cache } from "react";
import { ALL_OFF, type Features } from "@/domain/features/switches";
import { FEATURES, type Feature } from "@/server/config";
import { createAdminClient } from "@/server/supabase/admin";

/**
 * Which partner features are on, read from feature_switches once per page load. If the
 * switches can't be read, every partner feature counts as off.
 */
export const getFeatures = cache(async (): Promise<Features> => {
  try {
    const { data, error } = await createAdminClient()
      .from("feature_switches")
      .select("key, enabled");
    if (error || !data) return { ...ALL_OFF };
    const on = new Set(data.filter((r) => r.enabled).map((r) => r.key));
    return Object.fromEntries(FEATURES.map((f) => [f, on.has(f)])) as Record<Feature, boolean>;
  } catch {
    return { ...ALL_OFF };
  }
});
