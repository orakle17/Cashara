import type { Metadata } from "next";
import Link from "next/link";
import { CATEGORY_SEARCH, isOfferCategory } from "@/domain/offers/search";
import { formatNaira } from "@/lib/format";
import { logView, requireStaff } from "@/server/admin/staff";
import { createAdminClient } from "@/server/supabase/admin";
import { AdminHeader } from "../AdminHeader";
import { notifyWaitlist } from "./actions";
import { NotifyWaitlistForm } from "./forms";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Offers" };

type Props = { searchParams: Promise<{ saved?: string }> };

export default async function AdminOffersPage({ searchParams }: Props) {
  const staff = await requireStaff();
  const admin = createAdminClient();
  const [{ data: partners }, { data: products }, waiting, { saved }] = await Promise.all([
    admin.from("partners").select("*").order("name"),
    admin.from("products").select("*").order("category").order("name"),
    admin
      .from("credit_builder_waitlist")
      .select("id", { count: "exact", head: true })
      .is("notified_at", null),
    searchParams,
  ]);
  await logView(staff, "products", null);
  const partnerName = new Map((partners ?? []).map((p) => [p.id, p.name]));
  const isAdmin = staff.role === "administrator";
  return (
    <>
      <AdminHeader staff={staff} />
      <main className="flex flex-col gap-4 px-5 pt-5 pb-10">
        <h1 className="text-[28px] leading-[1.1] font-extrabold tracking-[-0.8px]">Offers</h1>
        {saved && (
          <p role="status" className="rounded-[18px] bg-mint-light px-4 py-3 text-sm font-semibold">
            Saved.
          </p>
        )}
        <Link
          href="/admin/offers/handoffs"
          className="flex min-h-14 items-center justify-between rounded-3xl bg-lilac px-4 font-extrabold"
        >
          Hand-offs to partners <span aria-hidden="true">→</span>
        </Link>

        <section className="flex flex-col gap-2 rounded-3xl bg-card p-4">
          <h2 className="text-[17px] font-extrabold">Credit builder waiting list</h2>
          <p className="text-sm text-muted">
            {waiting.count ?? 0} {waiting.count === 1 ? "person is" : "people are"} waiting to hear
            when a credit builder is ready.
          </p>
          {isAdmin && <NotifyWaitlistForm action={notifyWaitlist} />}
        </section>

        <section className="flex flex-col gap-2 rounded-3xl bg-card p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-extrabold">Partners</h2>
            {isAdmin && (
              <Link
                href="/admin/offers/partner/new"
                className="flex min-h-11 items-center text-sm font-extrabold text-brand-text"
              >
                Add a partner
              </Link>
            )}
          </div>
          <ul className="flex flex-col">
            {(partners ?? []).map((p, i, all) => (
              <li key={p.id} className={i < all.length - 1 ? "border-b border-divider" : ""}>
                <Link href={`/admin/offers/partner/${p.id}`} className="flex flex-col py-2.5">
                  <span className="text-[15px] font-extrabold">{p.name}</span>
                  <span className="text-[13px] text-muted">
                    {p.status} · {p.regulator ?? "No regulator"} ·{" "}
                    {p.licence_number ?? "No licence number"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-2 rounded-3xl bg-card p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-extrabold">Products</h2>
            {isAdmin && (
              <Link
                href="/admin/offers/product/new"
                className="flex min-h-11 items-center text-sm font-extrabold text-brand-text"
              >
                Add a product
              </Link>
            )}
          </div>
          <ul className="flex flex-col">
            {(products ?? []).map((p, i, all) => (
              <li key={p.id} className={i < all.length - 1 ? "border-b border-divider" : ""}>
                <Link href={`/admin/offers/product/${p.id}`} className="flex flex-col py-2.5">
                  <span className="text-[15px] font-extrabold">
                    {p.name} · {partnerName.get(p.partner_id)}
                  </span>
                  <span className="text-[13px] text-muted">
                    {isOfferCategory(p.category)
                      ? CATEGORY_SEARCH[p.category].label
                      : "Credit builder"}{" "}
                    ·{" "}
                    {p.pricing === "builder"
                      ? `Holds ${formatNaira(Number(p.amount))}, total ${formatNaira(Number(p.total_cost))}`
                      : p.pricing === "plan"
                        ? `Plan, total ${formatNaira(Number(p.total_cost))}`
                        : `Loan ${formatNaira(Number(p.min_amount))}–${formatNaira(Number(p.max_amount))}, ${p.monthly_rate_pct}% a month`}{" "}
                    · {p.active ? "Active" : "Off"}
                    {p.reports_to_crc ? " · Reports to CRC" : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        {!isAdmin && (
          <p className="text-xs text-muted">
            Only administrators can change partners and products.
          </p>
        )}
      </main>
    </>
  );
}
