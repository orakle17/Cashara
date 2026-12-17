import "server-only";
import { normaliseEntry, type PilotEntry } from "@/domain/pilot/entry";
import { formatDate, formatTime, maskPhone } from "@/lib/format";
import { filesOf, type UploadStatus } from "@/server/pilot";
import { createAdminClient } from "@/server/supabase/admin";

export const UPLOAD_STATUS_LABEL: Record<UploadStatus, string> = {
  waiting: "New",
  entering: "Being typed in",
  checking: "Waiting for a check",
  published: "Published",
  needs_new_file: "Asked for a new file",
  withdrawn: "Withdrawn by person",
};

export const UPLOAD_FILTERS: Array<UploadStatus | "open"> = [
  "open",
  "waiting",
  "entering",
  "checking",
  "needs_new_file",
  "published",
  "withdrawn",
];

export function isUploadStatus(value: unknown): value is UploadStatus {
  return typeof value === "string" && value in UPLOAD_STATUS_LABEL;
}

const when = (at: string) => `${formatDate(at)}, ${formatTime(at)}`;

export interface AdminUploadRow {
  id: string;
  status: UploadStatus;
  statusLabel: string;
  firstName: string;
  phone: string;
  files: number;
  shared: string;
}

export async function listUploads(filter: UploadStatus | "open"): Promise<AdminUploadRow[]> {
  const admin = createAdminClient();
  let query = admin
    .from("pilot_uploads")
    .select("id, user_id, full_name, status, files, created_at")
    .order("created_at", { ascending: true })
    .limit(200);
  query =
    filter === "open"
      ? query.in("status", ["waiting", "entering", "checking"])
      : query.eq("status", filter);
  const { data: rows, error } = await query;
  if (error) throw new Error("Couldn't load uploads");
  if (!rows?.length) return [];
  const { data: profiles } = await admin
    .from("profiles")
    .select("user_id, phone")
    .in(
      "user_id",
      rows.map((r) => r.user_id),
    );
  const phones = new Map((profiles ?? []).map((p) => [p.user_id, p.phone]));
  return rows.flatMap((r) =>
    isUploadStatus(r.status)
      ? [
          {
            id: r.id,
            status: r.status,
            statusLabel: UPLOAD_STATUS_LABEL[r.status],
            firstName: r.full_name.split(" ")[0] ?? "",
            phone: maskPhone(phones.get(r.user_id)),
            files: filesOf(r.files).length,
            shared: formatDate(r.created_at),
          },
        ]
      : [],
  );
}

export interface AdminUploadDetail {
  id: string;
  userId: string;
  consentId: string;
  status: UploadStatus;
  statusLabel: string;
  fullName: string;
  phone: string;
  shared: string;
  files: Array<{ index: number; type: string; size: number }>;
  consent: { version: string; text: string; grantedAt: string; withdrawnAt: string | null } | null;
  entry: PilotEntry;
  hasEntry: boolean;
  enteredBy: { id: string; name: string } | null;
  checkedBy: string | null;
  message: string | null;
}

export async function loadUploadDetail(id: string): Promise<AdminUploadDetail | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const admin = createAdminClient();
  const { data: u } = await admin.from("pilot_uploads").select("*").eq("id", id).maybeSingle();
  if (!u || !isUploadStatus(u.status)) return null;
  const staffIds = [u.entered_by, u.checked_by].filter((x): x is string => !!x);
  const [profile, consent, staff] = await Promise.all([
    admin.from("profiles").select("phone").eq("user_id", u.user_id).maybeSingle(),
    admin
      .from("consents")
      .select("wording_version, wording_text, granted_at, withdrawn_at")
      .eq("id", u.consent_id)
      .maybeSingle(),
    staffIds.length
      ? admin.from("staff_members").select("id, display_name").in("id", staffIds)
      : Promise.resolve({ data: [] as Array<{ id: string; display_name: string }> }),
  ]);
  const names = new Map((staff.data ?? []).map((s) => [s.id, s.display_name]));
  return {
    id: u.id,
    userId: u.user_id,
    consentId: u.consent_id,
    status: u.status,
    statusLabel: UPLOAD_STATUS_LABEL[u.status],
    fullName: u.full_name,
    phone: maskPhone(profile.data?.phone),
    shared: when(u.created_at),
    files: filesOf(u.files).map((f, index) => ({ index, type: f.type, size: f.size })),
    consent: consent.data
      ? {
          version: consent.data.wording_version,
          text: consent.data.wording_text,
          grantedAt: consent.data.granted_at,
          withdrawnAt: consent.data.withdrawn_at,
        }
      : null,
    entry: normaliseEntry(u.entry),
    hasEntry: u.entry !== null,
    enteredBy: u.entered_by
      ? { id: u.entered_by, name: names.get(u.entered_by) ?? "Team member" }
      : null,
    checkedBy: u.checked_by ? (names.get(u.checked_by) ?? "Team member") : null,
    message: u.message,
  };
}

/** The stored path of one of an upload's files, for viewing it. */
export async function uploadFilePath(
  id: string,
  index: number,
): Promise<{ path: string; type: string } | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await createAdminClient()
    .from("pilot_uploads")
    .select("files")
    .eq("id", id)
    .maybeSingle();
  const file = filesOf(data?.files)[index];
  return file ? { path: file.path, type: file.type } : null;
}

export async function staffMemberId(userId: string): Promise<string | null> {
  const { data } = await createAdminClient().rpc("staff_member_id", { p_staff_user_id: userId });
  return data ?? null;
}
