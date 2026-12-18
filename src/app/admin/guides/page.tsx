import type { Metadata } from "next";
import Link from "next/link";
import { GUIDE_TOPICS } from "@/domain/guides/format";
import { formatDate } from "@/lib/format";
import { requireStaff } from "@/server/admin/staff";
import { createAdminClient } from "@/server/supabase/admin";
import { AdminHeader } from "../AdminHeader";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Guides" };

export default async function AdminGuidesPage() {
  const staff = await requireStaff();
  const { data: guides } = await createAdminClient()
    .from("guides")
    .select("id, slug, topic, title, published, sort_order, updated_at, language")
    .order("sort_order")
    .order("title");
  const topic = (t: string) => GUIDE_TOPICS.find((x) => x.value === t)?.label ?? t;
  return (
    <>
      <AdminHeader staff={staff} />
      <main className="flex flex-col gap-4 px-5 pt-5 pb-10">
        <div className="flex items-end justify-between gap-3">
          <h1 className="text-[28px] leading-[1.1] font-extrabold tracking-[-0.8px]">
            Money guides
          </h1>
          {staff.role === "administrator" && (
            <Link
              href="/admin/guides/new"
              className="flex min-h-11 items-center rounded-full bg-brand px-4 text-sm font-extrabold"
            >
              Add a guide
            </Link>
          )}
        </div>
        <p className="text-sm leading-relaxed text-muted">
          Published guides show to everyone at /guides, signed in or not. Real people can&apos;t
          sign up until an administrator ticks &ldquo;Money guides read and approved&rdquo; on
          Launch.
        </p>
        <ul className="flex flex-col rounded-3xl bg-card px-4">
          {(guides ?? []).map((g, i, all) => (
            <li key={g.id} className={i < all.length - 1 ? "border-b border-divider" : ""}>
              <Link
                href={`/admin/guides/${g.id}`}
                className="flex min-h-16 items-center gap-3 py-3"
              >
                <span className="flex grow flex-col">
                  <span className="text-[15px] font-extrabold">{g.title}</span>
                  <span className="text-[13px] text-muted">
                    {g.language === "pcm" ? "Pidgin" : "English"} · {topic(g.topic)} · order{" "}
                    {g.sort_order} · changed {formatDate(g.updated_at)}
                  </span>
                </span>
                <span
                  className={`rounded-lg px-2 py-1 text-xs font-extrabold ${g.published ? "bg-mint-light text-brand-text" : "bg-lemon"}`}
                >
                  {g.published ? "Published" : "Draft"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
