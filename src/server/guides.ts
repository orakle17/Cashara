import { GUIDE_TOPICS, readingMinutes, type GuideTopic } from "@/domain/guides/format";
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
}

/** Published guides, grouped by topic in the order the team set. */
export async function loadGuideList(
  client: Client,
): Promise<Array<{ topic: GuideTopic; label: string; guides: GuideSummary[] }>> {
  const { data } = await client
    .from("guides")
    .select("slug, topic, title, summary, body")
    .eq("published", true)
    .order("sort_order")
    .order("title");
  const rows = (data ?? []).map((g) => ({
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

export async function loadGuide(client: Client, slug: string): Promise<Guide | null> {
  if (!/^[a-z0-9-]{1,60}$/.test(slug)) return null;
  const { data } = await client
    .from("guides")
    .select("slug, topic, title, summary, body, updated_at")
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();
  if (!data) return null;
  return {
    slug: data.slug,
    topic: data.topic as GuideTopic,
    title: data.title,
    summary: data.summary,
    body: data.body,
    minutes: readingMinutes(data.body),
    updatedAt: data.updated_at,
  };
}
