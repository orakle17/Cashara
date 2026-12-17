import type { Metadata } from "next";
import Link from "next/link";
import {
  isUploadStatus,
  listUploads,
  UPLOAD_FILTERS,
  UPLOAD_STATUS_LABEL,
} from "@/server/admin/pilot";
import { logView, requireStaff } from "@/server/admin/staff";
import type { UploadStatus } from "@/server/pilot";
import { AdminHeader } from "../AdminHeader";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Pilot reports" };

type Props = { searchParams: Promise<{ show?: string }> };

export default async function AdminPilotPage({ searchParams }: Props) {
  const staff = await requireStaff();
  const { show } = await searchParams;
  const filter: UploadStatus | "open" = isUploadStatus(show) ? show : "open";
  await logView(staff, "pilot_uploads", null);
  const rows = await listUploads(filter);

  return (
    <>
      <AdminHeader staff={staff} />
      <main className="flex flex-col gap-4 px-5 pt-5 pb-10">
        <h1 className="text-[28px] leading-[1.1] font-extrabold tracking-[-0.8px]">
          Pilot reports
        </h1>
        <p className="text-sm leading-relaxed text-muted">
          Reports people got from CRC themselves and shared with us. Type each one in, then a
          different team member checks it against the file and publishes it.
        </p>
        <nav aria-label="Show uploads" className="flex flex-wrap gap-2">
          {UPLOAD_FILTERS.map((f) => (
            <Link
              key={f}
              href={`/admin/pilot?show=${f}`}
              aria-current={f === filter ? "page" : undefined}
              className={`flex min-h-11 items-center rounded-full px-4 text-[13px] font-extrabold ${
                f === filter ? "bg-ink text-white" : "bg-card text-ink"
              }`}
            >
              {f === "open" ? "All open" : UPLOAD_STATUS_LABEL[f]}
            </Link>
          ))}
        </nav>
        {rows.length === 0 ? (
          <p className="rounded-3xl bg-card p-5 text-sm text-muted">Nothing here.</p>
        ) : (
          <ul className="flex flex-col rounded-3xl bg-card px-4">
            {rows.map((r, i) => (
              <li key={r.id} className={i < rows.length - 1 ? "border-b border-divider" : ""}>
                <Link href={`/admin/pilot/${r.id}`} className="flex flex-col gap-0.5 py-3.5">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-[15px] font-extrabold">
                      {r.firstName} · {r.phone}
                    </span>
                    <span className="shrink-0 rounded-full bg-violet-light px-2.5 py-1 text-xs font-extrabold text-violet-text">
                      {r.statusLabel}
                    </span>
                  </span>
                  <span className="text-[13px] text-muted">
                    {r.files === 1 ? "1 file" : `${r.files} files`} · shared {r.shared}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-muted">
          Oldest first. Opening this list, each upload and each file is written to the audit log.
        </p>
      </main>
    </>
  );
}
