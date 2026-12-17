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

export function filesProblem(files: Array<{ type: string; size: number }>): string | null {
  if (files.length === 0) return "Choose your report: a PDF, or photos of each page.";
  if (files.length > MAX_FILES)
    return `Choose up to ${MAX_FILES} files. A PDF is best if you have one.`;
  if (files.some((f) => !(f.type in ALLOWED_TYPES))) {
    return "That type of file won't work. Choose a PDF or photos (JPG or PNG).";
  }
  if (files.some((f) => f.size === 0)) return "One of the files is empty. Choose it again.";
  const total = files.reduce((sum, f) => sum + f.size, 0);
  if (total > MAX_TOTAL_BYTES) {
    return "The files are too big together (over 4 MB). Try fewer photos, or the PDF from CRC.";
  }
  return null;
}
