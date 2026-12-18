import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AccountType } from "@/domain/credit";
import { en, type Messages } from "@/i18n/en";
import { getMessages } from "@/server/i18n";
import { reasonLabel, type DisputeReason, type RecordKind } from "@/domain/disputes/reasons";
import { recordTitle, type DisputedRecord } from "@/domain/disputes/record";
import {
  canWithdraw,
  isDisputeStatus,
  isOpen,
  timeline,
  type DisputeStatus,
  type TimelineStep,
} from "@/domain/disputes/status";
import type { IdentityNumberType } from "@/lib/identity-number";
import { getConfig } from "@/server/adapters";
import type { Database } from "@/server/supabase/database.types";

type Client = SupabaseClient<Database>;

/** A dispute as the person's Disputes tab shows it. */
export interface DisputeView {
  id: string;
  kind: RecordKind;
  /** The account or search it's about, if that record is still stored. */
  recordId: string | null;
  title: string;
  sub: string;
  status: DisputeStatus;
  open: boolean;
  reason: string;
  note: string | null;
  steps: TimelineStep[];
  canWithdraw: boolean;
}

type AccountRow = Pick<
  Database["public"]["Tables"]["report_accounts"]["Row"],
  "id" | "account_type" | "lender_name" | "original_amount" | "opened_on"
>;
type EnquiryRow = Pick<
  Database["public"]["Tables"]["report_enquiries"]["Row"],
  "id" | "lender_name" | "enquiry_date"
>;

export function accountRecord(a: AccountRow): DisputedRecord {
  return {
    kind: "account",
    id: a.id,
    accountType: a.account_type as AccountType,
    lenderName: a.lender_name,
    originalAmount: Number(a.original_amount),
    openedOn: a.opened_on,
  };
}

export function enquiryRecord(e: EnquiryRow): DisputedRecord {
  return { kind: "search", id: e.id, lenderName: e.lender_name, enquiryDate: e.enquiry_date };
}

const ACCOUNT_COLUMNS = "id, account_type, lender_name, original_amount, opened_on";
const ENQUIRY_COLUMNS = "id, lender_name, enquiry_date";

/** The record a dispute would be about. With the user client, only the person's own. */
export async function loadRecord(
  client: Client,
  kind: RecordKind,
  id: string,
): Promise<DisputedRecord | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  if (kind === "account") {
    const { data } = await client
      .from("report_accounts")
      .select(ACCOUNT_COLUMNS)
      .eq("id", id)
      .maybeSingle();
    return data ? accountRecord(data) : null;
  }
  const { data } = await client
    .from("report_enquiries")
    .select(ENQUIRY_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  return data ? enquiryRecord(data) : null;
}

/** Records for a set of disputes, by id. */
export async function loadRecords(
  client: Client,
  accountIds: string[],
  enquiryIds: string[],
): Promise<Map<string, DisputedRecord>> {
  const [accounts, enquiries] = await Promise.all([
    accountIds.length
      ? client.from("report_accounts").select(ACCOUNT_COLUMNS).in("id", accountIds)
      : { data: [] as AccountRow[] },
    enquiryIds.length
      ? client.from("report_enquiries").select(ENQUIRY_COLUMNS).in("id", enquiryIds)
      : { data: [] as EnquiryRow[] },
  ]);
  const records = new Map<string, DisputedRecord>();
  for (const a of accounts.data ?? []) records.set(a.id, accountRecord(a));
  for (const e of enquiries.data ?? []) records.set(e.id, enquiryRecord(e));
  return records;
}

type DisputeRow = Pick<
  Database["public"]["Tables"]["disputes"]["Row"],
  "id" | "report_account_id" | "report_enquiry_id" | "reason" | "user_note" | "status"
>;
type EventRow = Pick<
  Database["public"]["Tables"]["dispute_events"]["Row"],
  "dispute_id" | "status" | "message" | "created_at"
>;

/** Builds the Disputes tab cards. Pure, so the examples use it too. */
export function disputeViews(
  rows: DisputeRow[],
  events: EventRow[],
  records: Map<string, DisputedRecord>,
  m: Messages = en,
): DisputeView[] {
  return rows.flatMap((d) => {
    if (!isDisputeStatus(d.status)) return [];
    const kind: RecordKind = d.report_enquiry_id ? "search" : "account";
    const recordId = d.report_account_id ?? d.report_enquiry_id;
    const record = recordId ? records.get(recordId) : undefined;
    const { title, sub } = record
      ? recordTitle(record, m.disputes, m.report)
      : {
          title: kind === "search" ? m.disputes.aSearch : m.disputes.anAccount,
          sub: m.disputes.olderReport,
        };
    const own = events
      .filter((e) => e.dispute_id === d.id && isDisputeStatus(e.status))
      .map((e) => ({ status: e.status as DisputeStatus, message: e.message, at: e.created_at }));
    return [
      {
        id: d.id,
        kind,
        recordId,
        title,
        sub,
        status: d.status,
        open: isOpen(d.status),
        reason: reasonLabel(kind, d.reason as DisputeReason, m.disputes),
        note: d.user_note,
        steps: timeline(d.status, own, m.disputes),
        canWithdraw: canWithdraw(d.status),
      },
    ];
  });
}

/** The person's disputes, newest first, read with their own session. */
export async function loadDisputes(client: Client): Promise<DisputeView[]> {
  const { data: rows } = await client
    .from("disputes")
    .select("id, report_account_id, report_enquiry_id, reason, user_note, status")
    .order("created_at", { ascending: false });
  if (!rows?.length) return [];
  const [{ data: events }, records] = await Promise.all([
    client
      .from("dispute_events")
      .select("dispute_id, status, message, created_at")
      .in(
        "dispute_id",
        rows.map((r) => r.id),
      ),
    loadRecords(
      client,
      rows.flatMap((r) => (r.report_account_id ? [r.report_account_id] : [])),
      rows.flatMap((r) => (r.report_enquiry_id ? [r.report_enquiry_id] : [])),
    ),
  ]);
  return disputeViews(rows, events ?? [], records, await getMessages());
}

/** Unread "your dispute has an update" notifications. */
export async function unreadDisputeUpdates(client: Client): Promise<number> {
  const { count } = await client
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("type", "dispute_update")
    .is("read_at", null);
  return count ?? 0;
}

export async function markDisputeUpdatesRead(client: Client): Promise<void> {
  await client
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("type", "dispute_update")
    .is("read_at", null);
}

/** Whether the person gave an identity number (pilot users shared a report instead). */
export async function hasIdentityNumber(client: Client): Promise<boolean> {
  const { count } = await client
    .from("identity_checks")
    .select("id", { count: "exact", head: true })
    .eq("status", "verified");
  return (count ?? 0) > 0;
}

/** Which identity number the person signed up with (the setting, if none is stored). */
export async function loadIdType(client: Client): Promise<IdentityNumberType> {
  const { data } = await client
    .from("identity_checks")
    .select("id_type")
    .eq("status", "verified")
    .limit(1)
    .maybeSingle();
  const stored = data?.id_type;
  return stored === "bvn" || stored === "nin" ? stored : getConfig().identityNumber;
}

/**
 * EXAMPLE dispute for the example pages: the first record that doesn't match the person,
 * received a few days before the report and now with the team. Nothing is stored.
 */
export function exampleDisputes(
  accounts: Array<{
    id: string;
    accountType: AccountType;
    lenderName: string;
    originalAmount: number;
    openedOn: string;
    detailsMatch: { name: boolean; address: boolean; phone: boolean };
  }>,
  pulledAt: string,
  m: Messages = en,
): DisputeView[] {
  const a = accounts.find(
    (x) => !x.detailsMatch.name || !x.detailsMatch.address || !x.detailsMatch.phone,
  );
  if (!a) return [];
  const day = (n: number) => new Date(Date.parse(pulledAt) + n * 86_400_000).toISOString();
  const id = `example-dispute-${a.id}`;
  return disputeViews(
    [
      {
        id,
        report_account_id: a.id,
        report_enquiry_id: null,
        reason: "not_mine",
        user_note: m.disputes.exampleNote,
        status: "preparing_letter",
      },
    ],
    [
      { dispute_id: id, status: "submitted", message: null, created_at: day(1) },
      {
        dispute_id: id,
        status: "preparing_letter",
        message: m.disputes.exampleMessage,
        created_at: day(2),
      },
    ],
    new Map([
      [
        a.id,
        accountRecord({
          id: a.id,
          account_type: a.accountType,
          lender_name: a.lenderName,
          original_amount: a.originalAmount,
          opened_on: a.openedOn || null,
        }),
      ],
    ]),
    m,
  );
}
