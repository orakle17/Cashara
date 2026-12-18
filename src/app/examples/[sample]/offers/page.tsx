import type { Metadata } from "next";
import { say } from "@/i18n";
import { getLocale, getMessages } from "@/server/i18n";
import { notFound } from "next/navigation";
import { OffersHome } from "@/components/offers/OffersHome";
import { TabBar, type TabId } from "@/components/TabBar";
import { fitProfile } from "@/domain/offers/eligibility";
import { exampleTabHref } from "@/lib/tabs";
import { homeExtras, loadProducts } from "@/server/offers";
import { findSampleUser, loadSampleReport } from "@/server/sample-users";
import { createAdminClient } from "@/server/supabase/admin";
import { readAuthEnv } from "@/server/supabase/env";
import { exampleTips } from "@/server/tips";

type Props = { params: Promise<{ sample: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const user = findSampleUser((await params).sample);
  const m = await getMessages();
  return {
    title: user
      ? say(m.examples.titled, { page: m.offerPages.metaOffers, name: user.firstName })
      : m.offerPages.metaOffers,
  };
}

export default async function ExampleOffersPage({ params }: Props) {
  const user = findSampleUser((await params).sample);
  if (!user) notFound();
  const [result, products, all, locale] = await Promise.all([
    loadSampleReport(user),
    readAuthEnv() ? loadProducts(createAdminClient()) : Promise.resolve([]),
    getMessages(),
    getLocale(),
  ]);
  const report = result.status === "found" ? result.report : null;
  const extras = homeExtras(products, user.goal);
  const base = `/examples/${user.slug}`;
  return (
    <>
      <OffersHome
        base={`/examples/${user.slug}/offers`}
        recent={[]}
        applications={[]}
        goal={extras.goal}
        goalHref={null}
        latest={extras.latest}
        more={{
          tipsLeft: exampleTips(report, user.goal, locale).filter((t) => t.state !== "done").length,
          recordsToCheck: fitProfile(report).recordsToCheck,
          hrefs: {
            tips: `${base}/tips`,
            disputes: `${base}/report?tab=disputes`,
            build: `/examples/${user.slug}/build`,
          },
        }}
        note={
          <p className="px-1 text-[13px] leading-relaxed text-muted">
            {say(all.examples.offersNote, { name: user.firstName })}
          </p>
        }
      />
      <TabBar active="offers" hrefFor={(t: TabId) => exampleTabHref(user.slug, t)} />
    </>
  );
}
