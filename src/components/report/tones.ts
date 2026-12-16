import type { Tone } from "@/domain/report-view";

export const TONE_TEXT: Record<Tone, string> = {
  good: "text-brand-text",
  late: "text-[#a13b00]",
  check: "text-violet-text",
  neutral: "text-muted",
};

export const AVATAR_TINTS = ["bg-sky", "bg-lemon", "bg-peach", "bg-lilac", "bg-mint"] as const;

export function avatarTint(key: string): string {
  let n = 0;
  for (const c of key) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return AVATAR_TINTS[n % AVATAR_TINTS.length] ?? "bg-sky";
}
