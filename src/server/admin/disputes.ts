import "server-only";
import { COMPANY_NAME } from "@/content/legal";
import { disputeLetter } from "@/domain/disputes/letter";
import { reasonLabel, type DisputeReason, type RecordKind } from "@/domain/disputes/reasons";
import { recordForLetter, recordTitle } from "@/domain/disputes/record";
import {
  isDisputeStatus,
  STATUS_ADMIN_LABEL,
  STATUS_TEXT,
  type DisputeStatus,
} from "@/domain/disputes/status";
import { formatDate, formatTime, maskPhone } from "@/lib/format";
import type { IdentityNumberType } from "@/lib/identity-number";
import { loadRecords } from "@/server/disputes";
import { createAdminClient } from "@/server/supabase/admin";

export interface AdminDisputeRow {
  id: string;
  status: DisputeStatus;
  statusLabel: string;
  firstName: string;
  phone: string;
  record: string;
  reason: string;
  raised: string;
}

const LIST_LIMIT = 200;

/** The team's list: oldest waiting first. Shows first names and masked phones only. */
export async function listDisputes(filter: DisputeStatus | "open"): Promise<AdminDisputeRow[]> {
  const admin = createAdminClient();
  let query = admin
    .from("disputes")
    .select("id, user_id, report_account_id, report_enquiry_id, reason, status, created_at")
    .order("created_at", { ascending: true })
    .limit(LIST_LIMIT);
  query =
    filter === "open"
      ? query.in("status", ["submitted", "preparing_letter", "sent_to_bureau"])
      : query.eq("status", filter);
  const { data: rows, error } = await query;
  if (error) throw new Error("Couldn't load disputes");
  if (!rows?.length) return [];
  const [profiles, records] = await Promise.all([
    admin
      .from("profiles")
      .select("user_id, full_name, phone")
      .in(
        "user_id",
        rows.map((r) => r.user_id),
      ),
    loadRecords(
      admin,
      rows.flatMap((r) => (r.report_account_id ? [r.report_account_id] : [])),
      rows.flatMap((r) => (r.report_enquiry_id ? [r.report_enquiry_id] : [])),
    ),
  ]);
  const byUser = new Map((profiles.data ?? []).map((p) => [p.user_id, p]));
  return rows.flatMap((r) => {
    if (!isDisputeStatus(r.status)) return [];
    const kind: RecordKind = r.report_enquiry_id ? "search" : "account";
    const record = records.get(r.report_account_id ?? r.report_enquiry_id ?? "");
    const profile = byUser.get(r.user_id);
    return [
      {
        id: r.id,
        status: r.status,
        statusLabel: STATUS_ADMIN_LABEL[r.status],
        firstName: profile?.full_name?.split(" ")[0] ?? "No name yet",
        phone: maskPhone(profile?.phone),
        record: record ? recordTitle(record).title : "Record from an older report",
        reason: reasonLabel(kind, r.reason as DisputeReason),
        raised: formatDate(r.created_at),
      },
    ];
  });
}

export interface AdminDisputeDetail {
  id: string;
  userId: string;
  status: DisputeStatus;
  statusLabel: string;
  kind: RecordKind;
  fullName: string | null;
  phone: string;
  idLast4: string | null;
  idType: IdentityNumberType | null;
  record: { title: string; sub: string; forLetter: string } | null;
  reason: string;
  note: string | null;
  bureauReference: string | null;
  raised: string;
  consent: {
    id: string;
    version: string;
    text: string;
    grantedAt: string;
    withdrawnAt: string | null;
  } | null;
  events: Array<{ label: string; when: string; message: string | null }>;
  notes: Array<{ author: string; when: string; note: string }>;
  /** The letter for CRC, or null with what's missing. */
  letter: { text: string } | { missing: string };
}

const when = (at: string) => `${formatDate(at)}, ${formatTime(at)}`;

export async function loadDisputeDetail(id: string): Promise<AdminDisputeDetail | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const admin = createAdminClient();
  const { data: d } = await admin.from("disputes").select("*").eq("id", id).maybeSingle();
  if (!d || !isDisputeStatus(d.status)) return null;
  const kind: RecordKind = d.report_enquiry_id ? "search" : "account";
  const [profile, identity, consent, events, notes, records] = await Promise.all([
    admin.from("profiles").select("full_name, phone").eq("user_id", d.user_id).maybeSingle(),
    admin
      .from("identity_checks")
      .select("id_type, id_last4")
      .eq("user_id", d.user_id)
      .eq("status", "verified")
      .limit(1)
      .maybeSingle(),
    d.consent_id
      ? admin
          .from("consents")
          .select("id, wording_version, wording_text, granted_at, withdrawn_at")
          .eq("id", d.consent_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    admin
      .from("dispute_events")
      .select("status, message, created_at")
      .eq("dispute_id", d.id)
      .order("created_at"),
    admin
      .from("dispute_notes")
      .select("note, created_at, staff_id")
      .eq("dispute_id", d.id)
      .order("created_at"),
    loadRecords(
      admin,
      d.report_account_id ? [d.report_account_id] : [],
      d.report_enquiry_id ? [d.report_enquiry_id] : [],
    ),
  ]);
  // People in the pilot shared their own CRC report instead of giving an identity number.
  const { data: shared } = await admin
    .from("credit_reports")
    .select("pulled_at")
    .eq("user_id", d.user_id)
    .eq("source", "pilot_import")
    .order("pulled_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const staffIds = [...new Set((notes.data ?? []).map((n) => n.staff_id))];
  const { data: staffRows } = staffIds.length
    ? await admin.from("staff_members").select("id, display_name").in("id", staffIds)
    : { data: [] };
  const authors = new Map((staffRows ?? []).map((r) => [r.id, r.display_name]));
  const record = records.get(d.report_account_id ?? d.report_enquiry_id ?? "");
  const idType =
    identity.data?.id_type === "bvn" || identity.data?.id_type === "nin"
      ? identity.data.id_type
      : null;
  const fullName = profile.data?.full_name ?? null;
  const letterText = disputeLetter({
    date: formatDate(new Date()),
    company: COMPANY_NAME,
    fullName,
    idType,
    idLast4: identity.data?.id_last4 ?? null,
    sharedReportDate: shared ? formatDate(shared.pulled_at) : null,
    consentDate: consent.data ? formatDate(consent.data.granted_at) : "",
    kind,
    record: record ? recordForLetter(record) : "",
    reason: d.reason as DisputeReason,
    note: d.user_note,
  });
  const missing = [
    !fullName && "the person's full name",
    !identity.data?.id_last4 &&
      !shared &&
      "the last 4 digits of their identity number, or a report they shared",
    !record && "the record (it's from a report that was deleted)",
    !consent.data && "their consent",
  ].filter(Boolean);

  return {
    id: d.id,
    userId: d.user_id,
    status: d.status,
    statusLabel: STATUS_ADMIN_LABEL[d.status],
    kind,
    fullName,
    phone: maskPhone(profile.data?.phone),
    idLast4: identity.data?.id_last4 ?? null,
    idType,
    record: record ? { ...recordTitle(record), forLetter: recordForLetter(record) } : null,
    reason: reasonLabel(kind, d.reason as DisputeReason),
    note: d.user_note,
    bureauReference: d.bureau_reference,
    raised: when(d.created_at),
    consent: consent.data
      ? {
          id: consent.data.id,
          version: consent.data.wording_version,
          text: consent.data.wording_text,
          grantedAt: consent.data.granted_at,
          withdrawnAt: consent.data.withdrawn_at,
        }
      : null,
    events: (events.data ?? []).flatMap((e) =>
      isDisputeStatus(e.status)
        ? [{ label: STATUS_TEXT[e.status].label, when: when(e.created_at), message: e.message }]
        : [],
    ),
    notes: (notes.data ?? []).map((n) => ({
      author: authors.get(n.staff_id) ?? "Team member",
      when: when(n.created_at),
      note: n.note,
    })),
    letter: letterText
      ? { text: letterText }
      : { missing: `The letter needs ${missing.join(", ") || "more details"}.` },
  };
}
