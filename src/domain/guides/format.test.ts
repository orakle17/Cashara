import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  badLinks,
  isSafeHref,
  parseGuide,
  parseInline,
  readGuideForm,
  readingMinutes,
} from "./format";

describe("guide format", () => {
  it("reads headings, paragraphs and bullets", () => {
    const blocks = parseGuide(
      "Intro line one\nline two.\n\n## Step 1\n\n- First\n- Second **bold**\nAfter list.",
    );
    expect(blocks).toEqual([
      { kind: "paragraph", parts: [{ kind: "text", text: "Intro line one line two." }] },
      { kind: "heading", text: "Step 1" },
      {
        kind: "list",
        items: [
          [{ kind: "text", text: "First" }],
          [
            { kind: "text", text: "Second " },
            { kind: "bold", text: "bold" },
          ],
        ],
      },
      { kind: "paragraph", parts: [{ kind: "text", text: "After list." }] },
    ]);
  });
  it("keeps links to Cashara screens and https sites only", () => {
    expect(parseInline("See [Report](/report) or [FCCPC](https://fccpc.gov.ng).")).toEqual([
      { kind: "text", text: "See " },
      { kind: "link", text: "Report", href: "/report" },
      { kind: "text", text: " or " },
      { kind: "link", text: "FCCPC", href: "https://fccpc.gov.ng" },
      { kind: "text", text: "." },
    ]);
    for (const bad of [
      "javascript:alert(1)",
      "http://x.com",
      "//evil.com",
      "/\\evil.com",
      "data:text/html,hi",
    ]) {
      expect(isSafeHref(bad)).toBe(false);
      const parts = parseInline(`[click](${bad})`);
      expect(parts.some((p) => p.kind === "link")).toBe(false);
      expect(parts[0]).toEqual({ kind: "text", text: "click" });
    }
    expect(badLinks("[a](/ok) [b](javascript:x) **c**")).toEqual(["javascript:x"]);
  });
  it("shows HTML as plain words, never as code", () => {
    const blocks = parseGuide("<script>alert(1)</script>");
    expect(blocks).toEqual([
      { kind: "paragraph", parts: [{ kind: "text", text: "<script>alert(1)</script>" }] },
    ]);
  });
  it("estimates reading time", () => {
    expect(readingMinutes("one two")).toBe(1);
    expect(readingMinutes(Array(600).fill("word").join(" "))).toBe(3);
  });
});

describe("guide admin form", () => {
  const good = {
    title: "Making a budget",
    summary: "A simple way to see where your money goes.",
    slug: "make-a-budget",
    topic: "money",
    sort_order: "50",
    body: "## Step 1\n\nWrite down your take-home pay.",
    published: "on",
  };
  it("accepts a good guide", () => {
    const r = readGuideForm(good);
    expect(r.ok && r.row).toEqual({ ...good, language: "en", sort_order: 50, published: true });
    const pidgin = readGuideForm({ ...good, language: "pcm" });
    expect(pidgin.ok && pidgin.row.language).toBe("pcm");
    expect(readGuideForm({ ...good, language: "fr" }).ok).toBe(false);
  });
  it("refuses HTML, broken links and bad fields, in plain words", () => {
    const r = readGuideForm({
      ...good,
      slug: "Make A Budget",
      topic: "crypto",
      sort_order: "x",
      title: "",
      body: "Hello <b>there</b>, friend.",
    });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(Object.keys(r.errors).sort()).toEqual(["body", "slug", "sort_order", "title", "topic"]);
    expect(r.errors.body).toMatch(/can't contain HTML/);
    const link = readGuideForm({ ...good, body: "See [this](javascript:alert(1)) now please." });
    expect(!link.ok && link.errors.body).toMatch(/won't work: javascript:alert\(1/);
  });
  it("leaves a guide unpublished unless ticked", () => {
    const r = readGuideForm({ ...good, published: "" });
    expect(r.ok && r.row.published).toBe(false);
  });
});

describe("starter guides in the migration", () => {
  const sql = readFileSync(
    join(__dirname, "../../../supabase/migrations/20261226000000_guides.sql"),
    "utf8",
  );
  const bodies = [...sql.matchAll(/\$g\$([\s\S]*?)\$g\$/g)].map((m) => m[1]!);
  const screens = [
    "/report",
    "/tips",
    "/build",
    "/guides/loan-calculator",
    "/guides/budget-calculator",
  ];

  const pidgin = readFileSync(
    join(__dirname, "../../../supabase/migrations/20261228000000_languages.sql"),
    "utf8",
  );
  const pidginBodies = [...pidgin.matchAll(/\$g\$([\s\S]*?)\$g\$/g)].map((m) => m[1]!);

  it("has a Pidgin version of each guide, with the same links and no HTML", () => {
    expect(pidginBodies).toHaveLength(6);
    const links = (b: string) => [...b.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]).sort();
    pidginBodies.forEach((body, i) => {
      expect(badLinks(body)).toEqual([]);
      expect(/<\/?[a-z][^>]*>/i.test(body)).toBe(false);
      expect(links(body)).toEqual(links(bodies[i]!));
    });
  });
  it("has six guides, each a valid body with links only to real screens", () => {
    expect(bodies).toHaveLength(6);
    for (const body of bodies) {
      expect(body.length).toBeGreaterThan(20);
      expect(body.length).toBeLessThan(20000);
      expect(badLinks(body)).toEqual([]);
      expect(/<\/?[a-z][^>]*>/i.test(body)).toBe(false);
      for (const m of body.matchAll(/\]\(([^)]+)\)/g)) expect(screens).toContain(m[1]);
    }
  });
  it("never promises a score, approval or loan", () => {
    const all = bodies.join("\n").toLowerCase();
    for (const word of [
      "guaranteed",
      "you will be approved",
      "boost your score",
      "instant approval",
    ])
      expect(all).not.toContain(word);
  });
});
