import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { BackLink } from "@/components/guides/BackLink";
import { GuideBody } from "@/components/guides/GuideBody";
import { GUIDE_TOPICS } from "@/domain/guides/format";
import { formatDate } from "@/lib/format";
import { loadGuide } from "@/server/guides";
import { createUserClient } from "@/server/supabase/server";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

// Read once per request, for both the page and its title.
const getGuide = cache(async (slug: string) => loadGuide(await createUserClient(), slug));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const guide = await getGuide(slug);
  return { title: guide?.title ?? "Money guides" };
}

export default async function GuidePage({ params }: Props) {
  const { slug } = await params;
  const guide = await getGuide(slug);
  if (!guide) notFound();
  const topic = GUIDE_TOPICS.find((t) => t.value === guide.topic)?.label;
  return (
    <main className="pb-12">
      <section className="bg-sky px-5 pt-3 pb-16">
        <BackLink href="/guides" label="Back to money guides" />
        <p className="mt-2 text-xs font-extrabold tracking-wide text-[#21405f] uppercase">
          {topic} · {guide.minutes} min read
        </p>
        <h1 className="mt-1 text-[32px] leading-[1.1] font-extrabold tracking-[-1px]">
          {guide.title}
        </h1>
      </section>
      <article className="relative mx-4 -mt-11 flex flex-col gap-4 rounded-[28px] bg-card p-5">
        <GuideBody body={guide.body} />
        <p className="border-t border-divider pt-3 text-[13px] leading-relaxed text-muted">
          Updated {formatDate(guide.updatedAt)}. This is general information, not advice about your
          own situation. Lenders make their own decisions.
        </p>
      </article>
      <div className="mx-4 mt-4">
        <Link
          href="/guides"
          className="flex min-h-12 items-center justify-center rounded-full border-2 border-ink text-[15px] font-extrabold"
        >
          More money guides
        </Link>
      </div>
    </main>
  );
}
