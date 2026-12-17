import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PARTNER_STATUSES, PARTNER_TYPES } from "@/domain/offers/admin-forms";
import { logView, requireStaff } from "@/server/admin/staff";
import { createAdminClient } from "@/server/supabase/admin";
import { AdminHeader } from "../../../AdminHeader";
import { savePartner } from "../../actions";
import { AdminForm } from "../../forms";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Partner" };

type Props = { params: Promise<{ id: string }> };

export default async function PartnerPage({ params }: Props) {
  const staff = await requireStaff();
  const { id } = await params;
  const isNew = id === "new";
  let initial: Record<string, string> = { status: "pending", type: "lender" };
  if (!isNew) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
    const { data: p } = await createAdminClient()
      .from("partners")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (!p) notFound();
    await logView(staff, "partners", p.id);
    initial = {
      name: p.name,
      type: p.type,
      licence_number: p.licence_number ?? "",
      regulator: p.regulator ?? "",
      status: p.status,
    };
  }
  return (
    <>
      <AdminHeader staff={staff} back={{ href: "/admin/offers", label: "Offers" }} />
      <main className="flex flex-col gap-4 px-5 pt-5 pb-10">
        <h1 className="text-[26px] leading-[1.15] font-extrabold">
          {isNew ? "Add a partner" : initial.name}
        </h1>
        <p className="text-sm leading-relaxed text-muted">
          Add a real partner only once there&apos;s a signed agreement. Until then, use an example
          partner whose name ends in &quot;(example)&quot;. Examples never show on the live app.
        </p>
        <AdminForm
          action={savePartner.bind(null, isNew ? null : id)}
          initial={initial}
          readOnly={staff.role !== "administrator"}
          submit={isNew ? "Add partner" : "Save"}
          fields={[
            { kind: "text", name: "name", label: "Name, as people will see it" },
            { kind: "select", name: "type", label: "Type", options: PARTNER_TYPES },
            { kind: "text", name: "licence_number", label: "Licence or registration number" },
            {
              kind: "text",
              name: "regulator",
              label: "Regulator",
              hint: "For example CBN or FCCPC",
            },
            { kind: "select", name: "status", label: "Status", options: PARTNER_STATUSES },
          ]}
        />
      </main>
    </>
  );
}
