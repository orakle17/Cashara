import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GuideBody } from "@/components/guides/GuideBody";
import { GUIDE_TOPICS } from "@/domain/guides/format";
import { requireStaff } from "@/server/admin/staff";
import { createAdminClient } from "@/server/supabase/admin";
import { AdminHeader } from "../../AdminHeader";
import { AdminForm } from "../../offers/forms";
import { saveGuide } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Guide" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> };

const HOW_TO_WRITE =
  "Plain text. Start a line with ## for a heading and - for a bullet. Leave a blank line between paragraphs. **Two stars** make words bold. Links: [words](/build) for a Cashara screen, or [words](https://…) for another site. No HTML.";

export default async function AdminGuidePage({ params, searchParams }: Props) {
  const staff = await requireStaff();
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);
  const isNew = id === "new";
  let initial: Record<string, string> = { topic: "money", sort_order: "100", language: "en" };
  let body = "";
  let slug = "";
  let published = false;
  if (!isNew) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
    const { data: g } = await createAdminClient()
      .from("guides")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (!g) notFound();
    initial = {
      title: g.title,
      summary: g.summary,
      slug: g.slug,
      language: g.language,
      topic: g.topic,
      sort_order: String(g.sort_order),
      body: g.body,
      published: g.published ? "on" : "",
    };
    body = g.body;
    slug = g.slug;
    published = g.published;
  }
  const readOnly = staff.role !== "administrator";
  return (
    <>
      <AdminHeader staff={staff} back={{ href: "/admin/guides", label: "All guides" }} />
      <main className="flex flex-col gap-4 px-5 pt-5 pb-10">
        <h1 className="text-[28px] leading-[1.1] font-extrabold tracking-[-0.8px]">
          {isNew ? "Add a guide" : initial.title}
        </h1>
        {saved && (
          <p role="status" className="rounded-[18px] bg-mint-light px-4 py-3 text-sm font-semibold">
            Saved.{" "}
            {published && (
              <Link href={`/guides/${slug}`} className="font-extrabold text-brand-text underline">
                See it as people do
              </Link>
            )}
          </p>
        )}
        <AdminForm
          action={saveGuide.bind(null, isNew ? null : id)}
          initial={initial}
          readOnly={readOnly}
          submit={isNew ? "Add guide" : "Save changes"}
          fields={[
            { kind: "text", name: "title", label: "Title" },
            {
              kind: "textarea",
              name: "summary",
              label: "One-line summary",
              hint: "Shown in the list.",
            },
            {
              kind: "text",
              name: "slug",
              label: "Web address",
              hint: "Small letters and dashes, like make-a-budget. A Pidgin version uses the same address as the English one. Changing it breaks old links.",
            },
            {
              kind: "select",
              name: "language",
              label: "Language",
              options: [
                { value: "en", label: "English" },
                { value: "pcm", label: "Pidgin (shown to people who chose Pidgin)" },
              ],
            },
            { kind: "select", name: "topic", label: "Topic", options: GUIDE_TOPICS },
            {
              kind: "text",
              name: "sort_order",
              label: "Order in the list",
              hint: "Lower numbers show first.",
              inputMode: "numeric",
            },
            { kind: "textarea", name: "body", label: "The guide", hint: HOW_TO_WRITE, rows: 18 },
            { kind: "check", name: "published", label: "Published (everyone can read it)" },
          ]}
        />
        {body && (
          <section
            aria-labelledby="preview"
            className="flex flex-col gap-3 rounded-3xl bg-card p-4"
          >
            <h2 id="preview" className="text-[17px] font-extrabold">
              Preview of the saved guide
            </h2>
            <GuideBody body={body} />
          </section>
        )}
      </main>
    </>
  );
}
