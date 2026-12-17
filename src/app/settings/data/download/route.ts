import { exportFileName } from "@/domain/privacy/export";
import { buildDataExport } from "@/server/privacy";
import { getSignedInUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";

export const dynamic = "force-dynamic";

/** "Download my data": one JSON file, read with the person's own session. */
export async function GET() {
  const user = await getSignedInUser();
  if (!user) return new Response("Sign in to download your data.", { status: 401 });
  const supabase = await createUserClient();
  try {
    const data = await buildDataExport(supabase);
    const logged = await supabase.rpc("log_data_download");
    if (logged.error?.code === "P0429") {
      return new Response(
        "You've downloaded your data many times this hour. Please try again in an hour.",
        { status: 429, headers: { "Content-Type": "text/plain; charset=utf-8" } },
      );
    }
    if (logged.error) throw new Error("Couldn't record the download");
    return new Response(JSON.stringify(data, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${exportFileName(data.generated_at)}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return new Response(
      "We couldn't put your data together just now. Go back and try again in a minute.",
      { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } },
    );
  }
}
