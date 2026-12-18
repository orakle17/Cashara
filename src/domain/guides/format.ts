/**
 * Money guides are written by the team in plain text with a few simple marks, never HTML:
 *
 *   ## A heading
 *   A paragraph. Blank lines separate paragraphs.
 *   - A bullet
 *   **bold words** and [link words](/a-cashara-screen) or [words](https://site)
 *
 * The page is built from these pieces as React text, so nothing typed can run as code.
 * Links may only go to a Cashara screen ("/…") or an https site.
 */

export type Inline =
  | { kind: "text"; text: string }
  | { kind: "bold"; text: string }
  | { kind: "link"; text: string; href: string };

export type Block =
  | { kind: "heading"; text: string }
  | { kind: "paragraph"; parts: Inline[] }
  | { kind: "list"; items: Inline[][] };

/** A link Cashara will show: a screen in the app, or an https address. */
export function isSafeHref(href: string): boolean {
  if (/\s/.test(href)) return false;
  if (href.startsWith("/")) return !href.startsWith("//") && !href.startsWith("/\\");
  try {
    const url = new URL(href);
    return url.protocol === "https:" && url.hostname.includes(".");
  } catch {
    return false;
  }
}

const INLINE = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;

export function parseInline(line: string): Inline[] {
  const parts: Inline[] = [];
  let last = 0;
  for (const m of line.matchAll(INLINE)) {
    if (m.index > last) parts.push({ kind: "text", text: line.slice(last, m.index) });
    if (m[1] !== undefined) {
      parts.push({ kind: "bold", text: m[1] });
    } else if (isSafeHref(m[3]!)) {
      parts.push({ kind: "link", text: m[2]!, href: m[3]! });
    } else {
      // An unsafe link shows as its words only.
      parts.push({ kind: "text", text: m[2]! });
    }
    last = m.index + m[0].length;
  }
  if (last < line.length) parts.push({ kind: "text", text: line.slice(last) });
  return parts;
}

export function parseGuide(body: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let list: Inline[][] | null = null;
  const flush = () => {
    if (paragraph.length) {
      blocks.push({ kind: "paragraph", parts: parseInline(paragraph.join(" ")) });
      paragraph = [];
    }
    if (list) {
      blocks.push({ kind: "list", items: list });
      list = null;
    }
  };
  for (const raw of body.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trim();
    if (line === "") {
      flush();
    } else if (line.startsWith("## ")) {
      flush();
      blocks.push({ kind: "heading", text: line.slice(3).trim() });
    } else if (line.startsWith("- ")) {
      if (paragraph.length) flush();
      (list ??= []).push(parseInline(line.slice(2).trim()));
    } else {
      if (list) flush();
      paragraph.push(line);
    }
  }
  flush();
  return blocks;
}

/** Links in a body that won't be shown as links, so the team can fix them before saving. */
export function badLinks(body: string): string[] {
  return [...body.matchAll(INLINE)]
    .filter((m) => m[1] === undefined && !isSafeHref(m[3]!))
    .map((m) => m[3]!);
}

/** About how long a guide takes to read, at 200 words a minute (at least 1). */
export function readingMinutes(body: string): number {
  const words = body.split(/\s+/).filter((w) => /\w/.test(w)).length;
  return Math.max(1, Math.round(words / 200));
}

export const GUIDE_TOPICS = [
  { value: "credit", label: "Your credit report" },
  { value: "borrowing", label: "Borrowing wisely" },
  { value: "money", label: "Managing money" },
] as const;
export type GuideTopic = (typeof GUIDE_TOPICS)[number]["value"];

export interface GuideRow {
  slug: string;
  language: "en" | "pcm";
  topic: GuideTopic;
  title: string;
  summary: string;
  body: string;
  sort_order: number;
  published: boolean;
}

/** Checks the admin form for a guide. Errors are in plain words, keyed by field. */
export function readGuideForm(
  v: Record<string, string>,
): { ok: true; row: GuideRow } | { ok: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const title = (v.title ?? "").trim();
  const summary = (v.summary ?? "").trim();
  const body = (v.body ?? "").replace(/\r\n?/g, "\n").trim();
  const slug = (v.slug ?? "").trim().toLowerCase();
  const topic = v.topic ?? "";
  const order = (v.sort_order ?? "").trim();

  if (title.length < 3 || title.length > 80) errors.title = "Use 3 to 80 characters.";
  if (summary.length < 10 || summary.length > 160) errors.summary = "Use 10 to 160 characters.";
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 60)
    errors.slug = "Use small letters, numbers and dashes, like make-a-budget.";
  if (!GUIDE_TOPICS.some((t) => t.value === topic)) errors.topic = "Choose a topic.";
  const language = v.language === "pcm" ? "pcm" : v.language === "en" || !v.language ? "en" : null;
  if (!language) errors.language = "Choose English or Pidgin.";
  if (!/^\d{1,4}$/.test(order)) errors.sort_order = "Use a whole number, like 10.";
  if (body.length < 20 || body.length > 20000) errors.body = "Write 20 to 20,000 characters.";
  else if (/<\/?[a-z][^>]*>/i.test(body))
    errors.body = "Guides can't contain HTML. Use ## for headings and - for bullets.";
  else {
    const bad = badLinks(body);
    if (bad.length)
      errors.body = `These links won't work: ${bad.join(", ")}. Use a Cashara screen (starting with /) or an https address.`;
  }
  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    row: {
      slug,
      language: language ?? "en",
      topic: topic as GuideTopic,
      title,
      summary,
      body,
      sort_order: Number(order),
      published: v.published === "on",
    },
  };
}
