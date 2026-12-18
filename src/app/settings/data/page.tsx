import type { Metadata } from "next";
import { getMessages } from "@/server/i18n";
import { EXPORT_SECTIONS, fieldLabel } from "@/domain/privacy/export";
import { formatDate, formatTime } from "@/lib/format";
import { buildDataExport } from "@/server/privacy";
import { requireUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";
import { SettingsShell } from "../Shell";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).dataScreen.metaTitle };
}

const HIDDEN = new Set([
  "id",
  "updated_at",
  "report_id",
  "tip_set_id",
  "template_id",
  "dispute_id",
  "consent_id",
  "partner_id",
  "product_id",
]);

function show(value: unknown, yesNo: [string, string] = ["Yes", "No"]): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? yesNo[0] : yesNo[1];
  if (Array.isArray(value)) return value.map((v) => show(v, yesNo)).join(", ");
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value)) {
    return `${formatDate(value)}, ${formatTime(value)}`;
  }
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return formatDate(value);
  if (typeof value === "object") return JSON.stringify(value);
  return String(value).replace(/_/g, " ");
}

export default async function DataPage() {
  await requireUser();
  const [data, all] = await Promise.all([buildDataExport(await createUserClient()), getMessages()]);
  const m = all.dataScreen;
  const sections: Record<string, string> = m.sections;
  return (
    <SettingsShell
      back="/settings"
      backLabel={all.settings.backToSettings}
      title={m.title}
      intro={m.intro}
    >
      <a
        href="/settings/data/download"
        download
        className="flex min-h-[58px] w-full items-center justify-center rounded-full bg-brand px-6 text-[17px] font-extrabold text-ink"
      >
        {m.download}
      </a>
      <p className="text-[13px] leading-relaxed text-muted">
        {m.fileNote} {m.about}
      </p>
      {EXPORT_SECTIONS.map(([key, title]) => {
        const rows = data.sections[key];
        return (
          <details key={key} className="rounded-3xl bg-card px-4">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-2 py-3 [&::-webkit-details-marker]:hidden">
              <span className="text-[15px] font-extrabold">{sections[key] ?? title}</span>
              <span className="text-[13px] font-semibold text-muted">
                {rows.length === 0 ? m.none : rows.length}
              </span>
            </summary>
            <div className="flex flex-col gap-2 pb-4">
              {rows.map((row, i) => (
                <dl
                  key={i}
                  className="grid grid-cols-2 gap-x-2.5 gap-y-1.5 rounded-2xl bg-page p-3"
                >
                  {Object.entries(row)
                    .filter(([k]) => !HIDDEN.has(k))
                    .map(([k, v]) => (
                      <div key={k} className="flex flex-col">
                        <dt className="text-xs text-muted">{fieldLabel(k)}</dt>
                        <dd className="text-[13px] font-semibold break-words">
                          {show(v, [m.yes, m.no])}
                        </dd>
                      </div>
                    ))}
                </dl>
              ))}
            </div>
          </details>
        );
      })}
    </SettingsShell>
  );
}
