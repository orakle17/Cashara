import { normalisePhone } from "@/lib/format";
import { getAdapters } from "@/server/adapters";
import { verifyWebhook } from "@/server/security/webhook";
import { signInText } from "@/server/sms-text";

/**
 * Supabase Auth "Send SMS" hook. Supabase makes and checks the sign-in code; it calls this
 * endpoint to send the text, which goes through our SMS adapter (the mock on test builds).
 * Requests must carry a valid signature made with SEND_SMS_HOOK_SECRET.
 */
export async function POST(request: Request) {
  const secret = process.env.SEND_SMS_HOOK_SECRET;
  if (!secret) return fail(503, "SMS hook isn't set up");

  const payload = await request.text();
  const signed = verifyWebhook(
    payload,
    {
      id: request.headers.get("webhook-id"),
      timestamp: request.headers.get("webhook-timestamp"),
      signature: request.headers.get("webhook-signature"),
    },
    secret,
  );
  if (!signed) return fail(401, "Invalid signature");

  let phone: string | null = null;
  let code = "";
  try {
    const body = JSON.parse(payload) as { user?: { phone?: string }; sms?: { otp?: string } };
    phone = normalisePhone(body.user?.phone ?? "");
    code = body.sms?.otp ?? "";
  } catch {
    return fail(400, "Bad request");
  }
  if (!phone || !/^\d{4,10}$/.test(code)) return fail(400, "Bad request");

  try {
    await getAdapters().sms.send({ to: phone, body: signInText(code) });
  } catch {
    // Nothing personal in the error: Supabase shows the user a plain "couldn't send" message.
    return fail(500, "Couldn't send the text");
  }
  return Response.json({});
}

function fail(status: number, message: string) {
  return Response.json({ error: { http_code: status, message } }, { status });
}
