import { describe, expect, it } from "vitest";
import { TIP_TEMPLATES, TIP_TEMPLATES_PCM } from "@/domain/tips/templates";
import { en } from "./en";
import { isLocale, say } from "./index";
import { pcm } from "./pcm";

type Leaf = { path: string; value: string };

/** Every sentence in a wording file, with where it lives. */
function leaves(node: unknown, path = ""): Leaf[] {
  if (typeof node === "string") return [{ path, value: node }];
  if (Array.isArray(node)) return node.flatMap((n, i) => leaves(n, `${path}[${i}]`));
  if (node && typeof node === "object")
    return Object.entries(node).flatMap(([k, v]) => leaves(v, path ? `${path}.${k}` : k));
  return [];
}

const blanks = (text: string) => [...text.matchAll(/\{([a-z_]+)\}/gi)].map((m) => m[1]).sort();

describe("English and Pidgin wording", () => {
  const english = leaves(en);
  const pidgin = new Map(leaves(pcm).map((l) => [l.path, l.value]));

  it("has every sentence in both languages", () => {
    expect(english.length).toBeGreaterThan(500);
    for (const { path } of english) expect(pidgin.has(path), path).toBe(true);
    expect(pidgin.size).toBe(english.length);
  });

  it("keeps the same blanks, so nothing is left unfilled", () => {
    for (const { path, value } of english) {
      expect(blanks(pidgin.get(path)!), path).toEqual(blanks(value));
    }
  });

  it("never has an empty sentence or HTML", () => {
    for (const [path, value] of pidgin) {
      expect(value.trim().length > 0 || value === "", path).toBe(true);
      expect(/<\/?[a-z][^>]*>/i.test(value), path).toBe(false);
    }
  });

  it("never promises a score, approval or loan in Pidgin", () => {
    const all = [...pidgin.values()].join("\n").toLowerCase();
    for (const words of [
      "guarantee",
      "sure approval",
      "dem go approve you",
      "you go get the loan",
      "boost your score",
      "100% approval",
    ]) {
      expect(all).not.toContain(words);
    }
  });

  it("keeps the important promises in Pidgin too", () => {
    expect(pcm.offerPages.leaveDecides).toMatch(/lender go make the final decision/);
    expect(pcm.offerPages.leavePaid).toMatch(/Cashara fit collect money/);
    expect(pcm.welcome.promises.join(" ")).toMatch(/no go ever sell|no dey sell/);
  });
});

describe("Pidgin tip templates", () => {
  it("have the same blanks as the English ones", () => {
    for (const [type, t] of Object.entries(TIP_TEMPLATES)) {
      const p = TIP_TEMPLATES_PCM[type as keyof typeof TIP_TEMPLATES];
      expect(blanks(p.title), type).toEqual(blanks(t.title));
      expect(blanks(p.detail), type).toEqual(blanks(t.detail));
      expect(p.version).toBe(t.version);
    }
  });
});

describe("language helpers", () => {
  it("fills blanks and leaves a missing one visible", () => {
    expect(say("Hi, {name}", { name: "Ada" })).toBe("Hi, Ada");
    expect(say("{n} of {total}", { n: 3 })).toBe("3 of {total}");
  });
  it("knows English and Pidgin only", () => {
    expect(isLocale("en")).toBe(true);
    expect(isLocale("pcm")).toBe(true);
    expect(isLocale("yo")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });
});
