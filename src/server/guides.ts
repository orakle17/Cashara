import { GUIDE_TOPICS, readingMinutes, type GuideTopic } from "@/domain/guides/format";
import type { Locale } from "@/i18n";
import type { createUserClient } from "@/server/supabase/server";

type Client = Awaited<ReturnType<typeof createUserClient>>;

export interface GuideSummary {
  slug: string;
  topic: GuideTopic;
  title: string;
  summary: string;
  minutes: number;
}

export interface Guide extends GuideSummary {
  body: string;
  updatedAt: string;
  /** True when a Pidgin reader is shown the English, because there's no Pidgin version yet. */
  englishFallback: boolean;
}

/** Published guides, grouped by topic in the order the team set. */
export async function loadGuideList(
  client: Client,
  locale: Locale = "en",
): Promise<Array<{ topic: GuideTopic; label: string; guides: GuideSummary[] }>> {
  const { data } = await client
    .from("guides")
    .select("slug, topic, title, summary, body, language")
    .eq("published", true)
    .order("sort_order")
    .order("title");
  // One row per guide: the chosen language where there's a version, else English.
  const bySlug = new Map<string, NonNullable<typeof data>[number]>();
  for (const g of data ?? []) {
    const have = bySlug.get(g.slug);
    if (!have || (g.language === locale && have.language !== locale)) bySlug.set(g.slug, g);
  }
  const rows = [...bySlug.values()].map((g) => ({
    slug: g.slug,
    topic: g.topic as GuideTopic,
    title: g.title,
    summary: g.summary,
    minutes: readingMinutes(g.body),
  }));
  return GUIDE_TOPICS.map((t) => ({
    topic: t.value,
    label: t.label,
    guides: rows.filter((g) => g.topic === t.value),
  })).filter((t) => t.guides.length > 0);
}

export async function loadGuide(
  client: Client,
  slug: string,
  locale: Locale = "en",
): Promise<Guide | null> {
  if (!/^[a-z0-9-]{1,60}$/.test(slug)) return null;
  const { data: rows } = await client
    .from("guides")
    .select("slug, topic, title, summary, body, updated_at, language")
    .eq("slug", slug)
    .eq("published", true);
  const data = rows?.find((g) => g.language === locale) ?? rows?.find((g) => g.language === "en");
  if (!data) return null;
  return {
    slug: data.slug,
    topic: data.topic as GuideTopic,
    title: data.title,
    summary: data.summary,
    body: data.body,
    minutes: readingMinutes(data.body),
    updatedAt: data.updated_at,
    englishFallback: locale !== "en" && data.language === "en",
  };
}
