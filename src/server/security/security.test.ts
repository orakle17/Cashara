import { createHmac, randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { hashIdentityNumber } from "./identity-hash";
import { decryptReport, encryptReport, toByteaHex } from "./report-encryption";
import { verifyWebhook } from "./webhook";

const pepper = "x".repeat(32);

describe("hashIdentityNumber", () => {
  it("gives a 64-character fingerprint that doesn't contain the number", () => {
    const hash = hashIdentityNumber("bvn", "22123456789", pepper);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain("22123456789");
  });
  it("is the same for the same number, and different for BVN and NIN or another pepper", () => {
    const a = hashIdentityNumber("bvn", "22123456789", pepper);
    expect(hashIdentityNumber("bvn", "22123456789", pepper)).toBe(a);
    expect(hashIdentityNumber("nin", "22123456789", pepper)).not.toBe(a);
    expect(hashIdentityNumber("bvn", "22123456789", "y".repeat(32))).not.toBe(a);
  });
  it("refuses a weak pepper or a bad number", () => {
    expect(() => hashIdentityNumber("bvn", "22123456789", "short")).toThrow(RangeError);
    expect(() => hashIdentityNumber("bvn", "1234", pepper)).toThrow(RangeError);
  });
});

describe("report encryption", () => {
  const key = randomBytes(32).toString("hex");
  it("round-trips and hides the content", () => {
    const report = { score: 612, lender: "Lender A (example)" };
    const blob = encryptReport(report, key);
    expect(blob.toString("utf8")).not.toContain("Lender A");
    expect(decryptReport(blob, key)).toEqual(report);
  });
  it("fails with the wrong key or if tampered with", () => {
    const blob = encryptReport({ score: 612 }, key);
    expect(() => decryptReport(blob, randomBytes(32).toString("hex"))).toThrow();
    const tampered = Buffer.from(blob);
    tampered[tampered.length - 1] = (tampered[tampered.length - 1] ?? 0) ^ 1;
    expect(() => decryptReport(tampered, key)).toThrow();
  });
  it("refuses a malformed key", () => {
    expect(() => encryptReport({}, "abc")).toThrow(RangeError);
  });
  it("writes Postgres bytea hex", () => {
    expect(toByteaHex(Buffer.from([1, 255]))).toBe("\\x01ff");
  });
});

describe("verifyWebhook", () => {
  const raw = randomBytes(24);
  const secret = `v1,whsec_${raw.toString("base64")}`;
  const now = new Date("2026-12-16T12:00:00Z");
  const timestamp = String(Math.floor(now.getTime() / 1000));
  const payload = JSON.stringify({ user: { phone: "2348031234567" }, sms: { otp: "123456" } });
  const sign = (body: string, ts = timestamp) =>
    `v1,${createHmac("sha256", raw).update(`msg_1.${ts}.${body}`).digest("base64")}`;

  it("accepts a correctly signed request", () => {
    expect(
      verifyWebhook(payload, { id: "msg_1", timestamp, signature: sign(payload) }, secret, now),
    ).toBe(true);
  });
  it("accepts when one of several signatures matches", () => {
    const signature = `v1,AAAA ${sign(payload)}`;
    expect(verifyWebhook(payload, { id: "msg_1", timestamp, signature }, secret, now)).toBe(true);
  });
  it("refuses a changed body, a wrong secret, missing headers or an old request", () => {
    expect(
      verifyWebhook(
        payload + " ",
        { id: "msg_1", timestamp, signature: sign(payload) },
        secret,
        now,
      ),
    ).toBe(false);
    expect(
      verifyWebhook(
        payload,
        { id: "msg_1", timestamp, signature: sign(payload) },
        `v1,whsec_${randomBytes(24).toString("base64")}`,
        now,
      ),
    ).toBe(false);
    expect(
      verifyWebhook(payload, { id: null, timestamp, signature: sign(payload) }, secret, now),
    ).toBe(false);
    const old = String(Number(timestamp) - 600);
    expect(
      verifyWebhook(
        payload,
        { id: "msg_1", timestamp: old, signature: sign(payload, old) },
        secret,
        now,
      ),
    ).toBe(false);
  });
});

describe("file encryption", () => {
  it("round-trips bytes and refuses a changed file", async () => {
    const { encryptBytes, decryptBytes } = await import("./report-encryption");
    const key = "a".repeat(64);
    const plain = Buffer.from([0x25, 0x50, 0x44, 0x46, 1, 2, 3]);
    const blob = encryptBytes(plain, key);
    expect(blob.includes(plain)).toBe(false);
    expect(decryptBytes(blob, key).equals(plain)).toBe(true);
    const tampered = Buffer.from(blob);
    const last = tampered.length - 1;
    tampered.writeUInt8(tampered.readUInt8(last) ^ 1, last);
    expect(() => decryptBytes(tampered, key)).toThrow();
  });
});
