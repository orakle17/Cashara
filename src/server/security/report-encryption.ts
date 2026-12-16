import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * Raw credit reports are encrypted on the server before they're stored, with a key kept
 * outside the database (CASHARA_REPORT_ENCRYPTION_KEY, 64 hex characters). AES-256-GCM.
 * Stored layout: version (1 byte) | IV (12) | auth tag (16) | ciphertext.
 */
const VERSION = 1;

function keyFrom(hex: string): Buffer {
  if (!/^[0-9a-f]{64}$/i.test(hex))
    throw new RangeError("Report encryption key must be 64 hex characters");
  return Buffer.from(hex, "hex");
}

export function encryptReport(data: unknown, keyHex: string): Buffer {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyFrom(keyHex), iv);
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(data), "utf8"), cipher.final()]);
  return Buffer.concat([Buffer.from([VERSION]), iv, cipher.getAuthTag(), ciphertext]);
}

export function decryptReport<T = unknown>(blob: Buffer, keyHex: string): T {
  if (blob[0] !== VERSION) throw new Error("Unknown report encryption version");
  const iv = blob.subarray(1, 13);
  const tag = blob.subarray(13, 29);
  const decipher = createDecipheriv("aes-256-gcm", keyFrom(keyHex), iv);
  decipher.setAuthTag(tag);
  const plain = Buffer.concat([decipher.update(blob.subarray(29)), decipher.final()]);
  return JSON.parse(plain.toString("utf8")) as T;
}

/** Postgres bytea in hex form ("\x…"), for inserting through the Supabase API. */
export function toByteaHex(blob: Buffer): string {
  return `\\x${blob.toString("hex")}`;
}
