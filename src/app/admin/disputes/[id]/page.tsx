import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DRAFT_LABEL } from "@/content/legal";
import { STATUS_ADMIN_LABEL, teamNextSteps } from "@/domain/disputes/status";
import { formatDate } from "@/lib/format";
import { identityNumberInfo } from "@/lib/identity-number";
import { getConfig } from "@/server/adapters";
import { loadDisputeDetail } from "@/server/admin/disputes";
import { canEditDisputes, logView, requireStaff } from "@/server/admin/staff";
import { AdminHeader } from "../../AdminHeader";
import { addNote, updateDispute } from "../actions";
import { CopyButton, NoteForm, UpdateForm } from "./forms";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dispute" };

type Props = { params: Promise<{ id: string }> };

export default async function AdminDisputePage({ params }: Props) {
  const staff = await requireStaff();
  const { id } = await params;
  const d = await loadDisputeDetail(id);
  if (!d) notFound();
  await logView(staff, "disputes", d.id);
  const canEdit = canEditDisputes(staff.role);
  const next = teamNextSteps(d.status);

  return (
    <>
      <AdminHeader staff={staff} back={{ href: "/admin/disputes", label: "All disputes" }} />
      <main className="flex flex-col gap-4 px-5 pt-5 pb-10">
        <div className="flex flex-col gap-1">
          <span className="self-start rounded-full bg-violet-light px-3 py-1 text-xs font-extrabold text-violet-text">
            {d.statusLabel}
          </span>
          <h1 className="text-[26px] leading-[1.15] font-extrabold tracking-[-0.6px]">
            {d.record?.title ?? "Record from an older report"}
          </h1>
          <p className="text-sm text-muted">{d.record?.sub}</p>
        </div>

        <Card title="What the person says">
          <Row label="What's wrong" value={d.reason} />
          <Row label="Their note" value={d.note ?? "No note"} />
          <Row label="Raised" value={d.raised} />
          <Row label="CRC reference" value={d.bureauReference ?? "Not sent yet"} />
        </Card>

        <Card title="The person">
          <Row label="Name" value={d.fullName ?? "No name yet"} />
          <Row label="Phone" value={d.phone} />
          <Row
            label={d.idType ? identityNumberInfo(d.idType).short : "Identity number"}
            value={d.idLast4 ? `Ends in ${d.idLast4}` : "Not checked"}
          />
        </Card>

        <Card title="Consent to send to CRC">
          {d.consent ? (
            <>
              <Row
                label="Given"
                value={`${formatDate(d.consent.grantedAt)} · wording ${d.consent.version}`}
              />
              <Row
                label="Status"
                value={
                  d.consent.withdrawnAt
                    ? `Withdrawn ${formatDate(d.consent.withdrawnAt)}`
                    : "Current"
                }
              />
              <p className="rounded-2xl bg-page p-3 text-[13px] leading-relaxed">
                {d.consent.text}
              </p>
            </>
          ) : (
            <p className="text-sm text-[#a13b00]">No consent: this can&apos;t be sent to CRC.</p>
          )}
        </Card>

        <Card title="Steps the person sees">
          <ol className="flex flex-col gap-2">
            {d.events.map((e, i) => (
              <li key={i} className="flex flex-col">
                <span className="text-sm font-extrabold">{e.label}</span>
                <span className="text-xs text-muted">{e.when}</span>
                {e.message && <span className="text-[13px]">&ldquo;{e.message}&rdquo;</span>}
              </li>
            ))}
          </ol>
        </Card>

        {canEdit && (next.length > 0 || d.status === "sent_to_bureau") && (
          <Card title="Update this dispute">
            <UpdateForm
              action={updateDispute.bind(null, d.id)}
              steps={next.map((s) => ({ value: s, label: STATUS_ADMIN_LABEL[s] }))}
              showReference={next.includes("sent_to_bureau") || d.status === "sent_to_bureau"}
              mockBureau={getConfig().providers.bureau === "mock"}
            />
          </Card>
        )}

        <Card title="Letter for CRC">
          <p className="text-xs font-semibold text-muted">{DRAFT_LABEL}</p>
          {"text" in d.letter ? (
            <>
              <pre className="rounded-2xl bg-page p-3 font-sans text-[13px] leading-relaxed whitespace-pre-wrap">
                {d.letter.text}
              </pre>
              <CopyButton text={d.letter.text} />
            </>
          ) : (
            <p className="text-sm text-[#a13b00]">{d.letter.missing}</p>
          )}
        </Card>

        <Card title="Team notes (the person never sees these)">
          {d.notes.length === 0 && <p className="text-sm text-muted">No notes yet.</p>}
          {d.notes.map((n, i) => (
            <div key={i} className="flex flex-col border-b border-divider pb-2 last:border-0">
              <span className="text-xs text-muted">
                {n.author} · {n.when}
              </span>
              <span className="text-sm whitespace-pre-wrap">{n.note}</span>
            </div>
          ))}
          {canEdit && <NoteForm action={addNote.bind(null, d.id)} />}
        </Card>
      </main>
    </>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5 rounded-3xl bg-card p-4">
      <h2 className="text-[17px] font-extrabold">{title}</h2>
      {children}
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <span className="text-xs text-muted">{label}</span>
      <span className="text-sm font-semibold">{value}</span>
    </div>
  );
}
