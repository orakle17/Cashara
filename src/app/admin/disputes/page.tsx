import type { Metadata } from "next";
import Link from "next/link";
import { isDisputeStatus, STATUS_ADMIN_LABEL, type DisputeStatus } from "@/domain/disputes/status";
import { listDisputes } from "@/server/admin/disputes";
import { logView, requireStaff } from "@/server/admin/staff";
import { AdminHeader } from "../AdminHeader";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Disputes" };

const FILTERS: Array<DisputeStatus | "open"> = [
  "open",
  "submitted",
  "preparing_letter",
  "sent_to_bureau",
  "resolved_corrected",
  "resolved_unchanged",
  "withdrawn",
];

type Props = { searchParams: Promise<{ show?: string }> };

export default async function AdminDisputesPage({ searchParams }: Props) {
  const staff = await requireStaff();
  const { show } = await searchParams;
  const filter: DisputeStatus | "open" = isDisputeStatus(show) ? show : "open";
  await logView(staff, "disputes", null);
  const rows = await listDisputes(filter);

  return (
    <>
      <AdminHeader staff={staff} />
      <main className="flex flex-col gap-4 px-5 pt-5 pb-10">
        <h1 className="text-[28px] leading-[1.1] font-extrabold tracking-[-0.8px]">Disputes</h1>
        <nav aria-label="Show disputes" className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <Link
              key={f}
              href={`/admin/disputes?show=${f}`}
              aria-current={f === filter ? "page" : undefined}
              className={`flex min-h-11 items-center rounded-full px-4 text-[13px] font-extrabold ${
                f === filter ? "bg-ink text-white" : "bg-card text-ink"
              }`}
            >
              {f === "open" ? "All open" : STATUS_ADMIN_LABEL[f]}
            </Link>
          ))}
        </nav>
        {rows.length === 0 ? (
          <p className="rounded-3xl bg-card p-5 text-sm text-muted">No disputes here.</p>
        ) : (
          <ul className="flex flex-col rounded-3xl bg-card px-4">
            {rows.map((r, i) => (
              <li key={r.id} className={i < rows.length - 1 ? "border-b border-divider" : ""}>
                <Link href={`/admin/disputes/${r.id}`} className="flex flex-col gap-0.5 py-3.5">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-[15px] font-extrabold">{r.record}</span>
                    <span className="shrink-0 rounded-full bg-violet-light px-2.5 py-1 text-xs font-extrabold text-violet-text">
                      {r.statusLabel}
                    </span>
                  </span>
                  <span className="text-[13px] text-muted">
                    {r.firstName} · {r.phone}
                  </span>
                  <span className="text-[13px] text-muted">
                    {r.reason} · raised {r.raised}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-muted">
          Oldest first. Opening this list and each dispute is written to the audit log.
        </p>
      </main>
    </>
  );
}
