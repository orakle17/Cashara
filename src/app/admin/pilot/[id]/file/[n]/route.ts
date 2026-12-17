import { ALLOWED_TYPES } from "@/domain/pilot/files";
import { uploadFilePath } from "@/server/admin/pilot";
import { findStaff, hasSecondStep, logView } from "@/server/admin/staff";
import { readPilotFile } from "@/server/pilot";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string; n: string }> };

/** Shows one uploaded file to a signed-in team member. Every view is in the audit log. */
export async function GET(_request: Request, { params }: Params) {
  const staff = await findStaff();
  if (!staff || !(await hasSecondStep())) return new Response("Sign in first.", { status: 401 });
  const { id, n } = await params;
  const file = await uploadFilePath(id, Number(n));
  if (!file || !(file.type in ALLOWED_TYPES)) return new Response("Not found.", { status: 404 });
  try {
    await logView(staff, "pilot_uploads", id);
    const bytes = await readPilotFile(file.path);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": file.type,
        "Content-Disposition": `inline; filename="report-page-${Number(n) + 1}.${ALLOWED_TYPES[file.type]}"`,
        "Cache-Control": "no-store, private",
        // Photos can't run anything; PDFs open in the browser's own viewer, which a sandbox blocks.
        ...(file.type.startsWith("image/")
          ? { "Content-Security-Policy": "sandbox; default-src 'none'; img-src 'self'" }
          : {}),
      },
    });
  } catch {
    return new Response("We couldn't open this file. Try again in a minute.", { status: 503 });
  }
}
