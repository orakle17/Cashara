import "server-only";
import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ALLOWED_TYPES } from "@/domain/pilot/files";
import { decryptBytes, encryptBytes } from "@/server/security/report-encryption";
import { createAdminClient } from "@/server/supabase/admin";
import type { Database } from "@/server/supabase/database.types";
import { authEnvOrThrow } from "@/server/supabase/env";

type Client = SupabaseClient<Database>;

/** Private bucket for the reports people upload in the pilot. Only the server reaches it. */
export const PILOT_BUCKET = "pilot-reports";

export interface StoredFile {
  path: string;
  type: string;
  size: number;
}

export type UploadStatus =
  "waiting" | "entering" | "checking" | "published" | "needs_new_file" | "withdrawn";

/** Encrypts each file and stores it under the person's own folder. */
export async function storePilotFiles(
  userId: string,
  files: Array<{ type: string; bytes: Buffer }>,
): Promise<StoredFile[]> {
  const key = authEnvOrThrow().reportEncryptionKey;
  const storage = createAdminClient().storage.from(PILOT_BUCKET);
  const stored: StoredFile[] = [];
  for (const f of files) {
    const path = `${userId}/${randomUUID()}.${ALLOWED_TYPES[f.type] ?? "bin"}.enc`;
    const { error } = await storage.upload(path, encryptBytes(f.bytes, key), {
      contentType: "application/octet-stream",
      upsert: false,
    });
    if (error) {
      await removePilotFiles(stored.map((s) => s.path));
      throw new Error("Couldn't store the file");
    }
    stored.push({ path, type: f.type, size: f.bytes.length });
  }
  return stored;
}

export async function readPilotFile(path: string): Promise<Buffer> {
  const { data, error } = await createAdminClient().storage.from(PILOT_BUCKET).download(path);
  if (error || !data) throw new Error("Couldn't read the file");
  return decryptBytes(Buffer.from(await data.arrayBuffer()), authEnvOrThrow().reportEncryptionKey);
}

export async function removePilotFiles(paths: string[]): Promise<void> {
  if (!paths.length) return;
  const { error } = await createAdminClient().storage.from(PILOT_BUCKET).remove(paths);
  if (error) throw new Error("Couldn't delete the files");
}

/** Every file a person uploaded: for deleting their account. */
export async function removeAllPilotFiles(userId: string): Promise<void> {
  const storage = createAdminClient().storage.from(PILOT_BUCKET);
  const { data, error } = await storage.list(userId, { limit: 1000 });
  if (error) throw new Error("Couldn't list the files");
  await removePilotFiles((data ?? []).map((f) => `${userId}/${f.name}`));
}

/** The files of uploads made under one consent: for when it's withdrawn. */
export async function removeFilesForConsent(userId: string, consentId: string): Promise<void> {
  const { data } = await createAdminClient()
    .from("pilot_uploads")
    .select("files")
    .eq("user_id", userId)
    .eq("consent_id", consentId);
  await removePilotFiles((data ?? []).flatMap((u) => filesOf(u.files).map((f) => f.path)));
}

export function filesOf(value: unknown): StoredFile[] {
  return Array.isArray(value)
    ? value.filter(
        (f): f is StoredFile =>
          !!f && typeof f === "object" && typeof (f as StoredFile).path === "string",
      )
    : [];
}

/** The person's newest upload, if any, read with their own session. */
export async function loadLatestUpload(
  client: Client,
): Promise<{ id: string; status: UploadStatus; message: string | null; createdAt: string } | null> {
  const { data } = await client
    .from("pilot_uploads")
    .select("id, status, message, created_at")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data
    ? {
        id: data.id,
        status: data.status as UploadStatus,
        message: data.message,
        createdAt: data.created_at,
      }
    : null;
}

export function isInProgress(status: UploadStatus): boolean {
  return status === "waiting" || status === "entering" || status === "checking";
}
