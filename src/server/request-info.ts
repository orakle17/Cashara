import "server-only";
import { headers } from "next/headers";

/** The caller's IP address and device, stored with a consent as proof of who agreed. */
export async function consentContext(): Promise<{ ip: string | null; device: string | null }> {
  const head = await headers();
  const ip = head.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
  return {
    ip: /^[0-9a-f.:]{3,45}$/i.test(ip) ? ip : null,
    device: (head.get("user-agent") ?? "").slice(0, 200) || null,
  };
}
