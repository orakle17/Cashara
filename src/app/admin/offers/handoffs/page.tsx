import type { Metadata } from "next";
import { handoffText, isHandoffStatus, teamHandoffSteps } from "@/domain/offers/handoff";
import { formatDate, formatNaira, maskPhone } from "@/lib/format";
import { canEditDisputes, logView, requireStaff } from "@/server/admin/staff";
import { createAdminClient } from "@/server/supabase/admin";
import { AdminHeader } from "../../AdminHeader";
import { updateHandoff } from "../actions";
import { HandoffForm } from "../forms";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Hand-offs" };

const STEP_LABEL: Record<string, string> = {
  approved: "Accepted the application",
  declined: "Didn't accept it",
  funded: "Paid out",
};

export default async function HandoffsPage() {
  const staff = await requireStaff();
  const admin = createAdminClient();
  const { data: rows } = await admin
    .from("referrals")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  await logView(staff, "referrals", null);
  const userIds = [...new Set((rows ?? []).map((r) => r.user_id))];
  const productIds = [...new Set((rows ?? []).map((r) => r.product_id))];
  const [{ data: profiles }, { data: products }] = await Promise.all([
    userIds.length
      ? admin.from("profiles").select("user_id, full_name, phone").in("user_id", userIds)
      : { data: [] },
    productIds.length
      ? admin.from("products").select("id, name, partner_id").in("id", productIds)
      : { data: [] },
  ]);
  const partnerIds = [...new Set((products ?? []).map((p) => p.partner_id))];
  const { data: partners } = partnerIds.length
    ? await admin.from("partners").select("id, name").in("id", partnerIds)
    : { data: [] };
  const person = new Map((profiles ?? []).map((p) => [p.user_id, p]));
  const product = new Map((products ?? []).map((p) => [p.id, p]));
  const partner = new Map((partners ?? []).map((p) => [p.id, p.name]));
  const canEdit = canEditDisputes(staff.role);
  return (
    <>
      <AdminHeader staff={staff} back={{ href: "/admin/offers", label: "Offers" }} />
      <main className="flex flex-col gap-4 px-5 pt-5 pb-10">
        <h1 className="text-[28px] leading-[1.1] font-extrabold tracking-[-0.8px]">
          Hand-offs to partners
        </h1>
        <p className="text-sm leading-relaxed text-muted">
          Each time someone went to a partner&apos;s website. Until partners report back by
          themselves, record here what the partner told you, using the reference.
        </p>
        {(rows ?? []).length === 0 && (
          <p className="rounded-3xl bg-card p-5 text-sm text-muted">None yet.</p>
        )}
        {(rows ?? []).map((r) => {
          if (!isHandoffStatus(r.status)) return null;
          const pr = product.get(r.product_id);
          const partnerName = pr ? (partner.get(pr.partner_id) ?? "Partner") : "Partner";
          const p = person.get(r.user_id);
          const steps = teamHandoffSteps(r.status);
          return (
            <section key={r.id} className="flex flex-col gap-1 rounded-3xl bg-card p-4">
              <p className="text-[15px] font-extrabold">
                {r.reference} · {pr?.name} · {partnerName}
              </p>
              <p className="text-[13px] text-muted">
                {p?.full_name?.split(" ")[0] ?? "Someone"} · {maskPhone(p?.phone)} ·{" "}
                {formatDate(r.created_at)}
                {r.amount ? ` · ${formatNaira(Number(r.amount))}` : ""}
              </p>
              <p className="text-sm font-semibold">{handoffText(r.status, partnerName).label}</p>
              {r.partner_reference && (
                <p className="text-xs text-muted">
                  Partner&apos;s reference: {r.partner_reference}
                </p>
              )}
              {r.fee_amount !== null && (
                <p className="text-xs text-muted">Fee: {formatNaira(Number(r.fee_amount))}</p>
              )}
              {canEdit && steps.length > 0 && (
                <HandoffForm
                  action={updateHandoff.bind(null, r.id)}
                  steps={steps.map((s) => ({ value: s, label: STEP_LABEL[s] ?? s }))}
                />
              )}
            </section>
          );
        })}
      </main>
    </>
  );
}
