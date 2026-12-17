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

/** Encrypts any bytes (also used for report files people upload in the pilot). */
export function encryptBytes(plain: Buffer, keyHex: string): Buffer {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyFrom(keyHex), iv);
  const ciphertext = Buffer.concat([cipher.update(plain), cipher.final()]);
  return Buffer.concat([Buffer.from([VERSION]), iv, cipher.getAuthTag(), ciphertext]);
}

export function decryptBytes(blob: Buffer, keyHex: string): Buffer {
  if (blob[0] !== VERSION) throw new Error("Unknown report encryption version");
  const iv = blob.subarray(1, 13);
  const tag = blob.subarray(13, 29);
  const decipher = createDecipheriv("aes-256-gcm", keyFrom(keyHex), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(blob.subarray(29)), decipher.final()]);
}

export function encryptReport(data: unknown, keyHex: string): Buffer {
  return encryptBytes(Buffer.from(JSON.stringify(data), "utf8"), keyHex);
}

export function decryptReport<T = unknown>(blob: Buffer, keyHex: string): T {
  return JSON.parse(decryptBytes(blob, keyHex).toString("utf8")) as T;
}

/** Postgres bytea in hex form ("\x…"), for inserting through the Supabase API. */
export function toByteaHex(blob: Buffer): string {
  return `\\x${blob.toString("hex")}`;
}
