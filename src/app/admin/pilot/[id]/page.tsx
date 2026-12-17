import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatDate } from "@/lib/format";
import { loadUploadDetail, staffMemberId } from "@/server/admin/pilot";
import { canEditDisputes, logView, requireStaff } from "@/server/admin/staff";
import { AdminHeader } from "../../AdminHeader";
import { publishEntry, returnUpload, saveEntry } from "../actions";
import { EntryForm } from "./EntryForm";
import { PublishPanel, ReturnForm } from "./panels";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Pilot report" };

type Props = { params: Promise<{ id: string }> };

export default async function AdminPilotUploadPage({ params }: Props) {
  const staff = await requireStaff();
  const { id } = await params;
  const u = await loadUploadDetail(id);
  if (!u) notFound();
  await logView(staff, "pilot_uploads", u.id);
  const canEdit = canEditDisputes(staff.role);
  const myId = await staffMemberId(staff.userId);
  const editable = canEdit && (u.status === "waiting" || u.status === "entering");
  const iEntered = !!u.enteredBy && u.enteredBy.id === myId;

  return (
    <>
      <AdminHeader staff={staff} back={{ href: "/admin/pilot", label: "All pilot reports" }} />
      <main className="flex flex-col gap-4 px-5 pt-5 pb-10">
        <div className="flex flex-col gap-1">
          <span className="self-start rounded-full bg-violet-light px-3 py-1 text-xs font-extrabold text-violet-text">
            {u.statusLabel}
          </span>
          <h1 className="text-[26px] leading-[1.15] font-extrabold tracking-[-0.6px]">
            {u.fullName}
          </h1>
          <p className="text-sm text-muted">
            {u.phone} · shared {u.shared}
          </p>
        </div>

        <section className="flex flex-col gap-2.5 rounded-3xl bg-card p-4">
          <h2 className="text-[17px] font-extrabold">The file they shared</h2>
          <p className="text-[13px] text-muted">
            Opens here, in a new tab. Don&apos;t download, forward or screenshot it.
          </p>
          <ul className="flex flex-wrap gap-2">
            {u.files.map((f) => (
              <li key={f.index}>
                <a
                  href={`/admin/pilot/${u.id}/file/${f.index}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-h-11 items-center rounded-full border-2 border-ink px-4 text-sm font-extrabold"
                >
                  {f.type === "application/pdf" ? "PDF" : "Photo"} {f.index + 1} ·{" "}
                  {Math.max(1, Math.round(f.size / 1024))} KB
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-1.5 rounded-3xl bg-card p-4">
          <h2 className="text-[17px] font-extrabold">Consent to share it</h2>
          {u.consent ? (
            <>
              <p className="text-sm font-semibold">
                Given {formatDate(u.consent.grantedAt)} · wording {u.consent.version} ·{" "}
                {u.consent.withdrawnAt
                  ? `withdrawn ${formatDate(u.consent.withdrawnAt)}`
                  : "current"}
              </p>
              <p className="rounded-2xl bg-page p-3 text-[13px] leading-relaxed">
                {u.consent.text}
              </p>
            </>
          ) : (
            <p className="text-sm text-[#a13b00]">No consent found: don&apos;t use this file.</p>
          )}
        </section>

        {u.message && (
          <p className="rounded-[18px] bg-peach px-4 py-3 text-sm">
            <span className="font-extrabold">Message to the person: </span>
            {u.message}
          </p>
        )}

        {u.enteredBy && (
          <p className="text-sm text-muted">
            Typed in by {u.enteredBy.name}
            {u.checkedBy ? ` · checked and published by ${u.checkedBy}` : ""}
          </p>
        )}

        {u.status === "checking" && canEdit && (
          <PublishPanel
            iEntered={iEntered}
            publish={publishEntry.bind(null, u.id)}
            sendBack={returnUpload.bind(null, u.id, "entering")}
          />
        )}

        {(editable || u.hasEntry) && (
          <EntryForm initial={u.entry} readOnly={!editable} action={saveEntry.bind(null, u.id)} />
        )}
        {!editable && !u.hasEntry && (
          <p className="rounded-3xl bg-card p-5 text-sm text-muted">Nothing typed in yet.</p>
        )}

        {canEdit && ["waiting", "entering", "checking"].includes(u.status) && (
          <ReturnForm action={returnUpload.bind(null, u.id, "needs_new_file")} />
        )}
      </main>
    </>
  );
}
