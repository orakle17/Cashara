import { say } from "@/i18n";
import { en, type Messages } from "@/i18n/en";

/** What the person can upload: their CRC self-enquiry report as a PDF or photos of its pages. */

export const ALLOWED_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export const MAX_FILES = 5;
/** Kept under the hosting limit for one request. Photos are shrunk on the phone first. */
export const MAX_TOTAL_BYTES = 4 * 1024 * 1024;

export function filesProblem(
  files: Array<{ type: string; size: number }>,
  m: Messages["upload"]["errors"] = en.upload.errors,
): string | null {
  if (files.length === 0) return m.noFiles;
  if (files.length > MAX_FILES) return say(m.tooMany, { max: MAX_FILES });
  if (files.some((f) => !(f.type in ALLOWED_TYPES))) return m.wrongType;
  if (files.some((f) => f.size === 0)) return m.empty;
  const total = files.reduce((sum, f) => sum + f.size, 0);
  if (total > MAX_TOTAL_BYTES) return m.tooBig;
  return null;
}
