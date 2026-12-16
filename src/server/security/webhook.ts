import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Checks a Standard Webhooks signature, as sent by Supabase Auth hooks.
 * secret: "v1,whsec_<base64>" (as shown in the Supabase dashboard).
 */
export function verifyWebhook(
  payload: string,
  headers: { id: string | null; timestamp: string | null; signature: string | null },
  secret: string,
  now: Date = new Date(),
  toleranceSeconds = 300,
): boolean {
  const { id, timestamp, signature } = headers;
  if (!id || !timestamp || !signature) return false;
  const sent = Number(timestamp);
  if (!Number.isFinite(sent) || Math.abs(now.getTime() / 1000 - sent) > toleranceSeconds)
    return false;

  const base64Secret = secret.replace(/^v1,/, "").replace(/^whsec_/, "");
  const key = Buffer.from(base64Secret, "base64");
  if (key.length === 0) return false;
  const expected = createHmac("sha256", key).update(`${id}.${timestamp}.${payload}`).digest();

  return signature.split(" ").some((part) => {
    const [version, value] = part.split(",");
    if (version !== "v1" || !value) return false;
    const given = Buffer.from(value, "base64");
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}
