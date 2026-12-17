import type { TabId } from "@/components/TabBar";

/** Where each tab goes for someone signed in. */
export function appTabHref(tab: TabId): string {
  if (tab === "home") return "/home";
  if (tab === "build") return "/soon?screen=build&from=me";
  return `/${tab}`;
}

/** Where each tab goes on an example person's pages. */
export function exampleTabHref(slug: string, tab: TabId): string {
  const base = `/examples/${slug}`;
  if (tab === "home") return base;
  if (tab === "build") return `/soon?screen=build&from=${slug}`;
  return `${base}/${tab}`;
}
