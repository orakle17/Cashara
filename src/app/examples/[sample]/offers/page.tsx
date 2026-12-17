import type { Metadata } from "next";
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
  return { title: user ? `Offers · ${user.firstName} (example)` : "Offers" };
}

export default async function ExampleOffersPage({ params }: Props) {
  const user = findSampleUser((await params).sample);
  if (!user) notFound();
  const [result, products] = await Promise.all([
    loadSampleReport(user),
    readAuthEnv() ? loadProducts(createAdminClient()) : Promise.resolve([]),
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
          tipsLeft: exampleTips(report, user.goal).filter((t) => t.state !== "done").length,
          recordsToCheck: fitProfile(report).recordsToCheck,
          hrefs: {
            tips: `${base}/tips`,
            disputes: `${base}/report?tab=disputes`,
            build: `/soon?screen=build&from=${user.slug}`,
          },
        }}
        note={
          <p className="px-1 text-[13px] leading-relaxed text-muted">
            Example: {user.firstName} isn&apos;t a real person, and every partner and offer here is
            an example.
          </p>
        }
      />
      <TabBar active="offers" hrefFor={(t: TabId) => exampleTabHref(user.slug, t)} />
    </>
  );
}
