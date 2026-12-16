/**
 * Removes personal data from anything sent to error tracking (CLAUDE.md: never write
 * names, phone numbers, BVNs or report contents to logs or error reports).
 */

const PATTERNS: Array<[RegExp, string]> = [
  [/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email]"],
  // Nigerian phone numbers in any common format.
  [/(?:\+?234|\b0)[\s-]?[789][01]\d(?:[\s-]?\d){7}\b/g, "[phone]"],
  // BVNs, NINs and other long digit runs (10+ digits).
  [/\b\d{10,}\b/g, "[number]"],
];

/** Keys whose values are always dropped, wherever they appear. */
const SENSITIVE_KEYS =
  /^(bvn|nin|id_?number|idNumber|phone|phoneE164|full_?name|fullName|name|email|address|cookies?|authorization|raw_?report|rawReport|user|ip_address|headers|query_string|data)$/i;

export function scrubText(text: string): string {
  return PATTERNS.reduce((out, [pattern, replacement]) => out.replace(pattern, replacement), text);
}

export function scrub<T>(value: T, depth = 0): T {
  if (depth > 8) return "[removed]" as T;
  if (typeof value === "string") return scrubText(value) as T;
  if (Array.isArray(value)) return value.map((v) => scrub(v, depth + 1)) as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, v] of Object.entries(value)) {
      out[key] = SENSITIVE_KEYS.test(key) ? "[removed]" : scrub(v, depth + 1);
    }
    return out as T;
  }
  return value;
}
