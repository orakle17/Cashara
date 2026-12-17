import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OffersHome } from "@/components/offers/OffersHome";
import { TabBar, type TabId } from "@/components/TabBar";
import { BROKER_LINE } from "@/content/legal";
import { appTabHref } from "@/lib/tabs";
import { getConfig } from "@/server/adapters";
import { loadApplications, loadRecentSearches } from "@/server/offers";
import { requireUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Offers" };

const PROBLEMS: Record<string, string> = {
  unavailable: "That offer isn't available any more. Search again to see what is.",
  handoff: "We couldn't open the lender's website just now. Nothing was shared: please try again.",
  too_many: "You've gone to lenders 10 times today. Please try again tomorrow.",
};

type Props = { searchParams: Promise<{ problem?: string }> };

export default async function OffersPage({ searchParams }: Props) {
  await requireUser();
  if (!getConfig().features.offers) redirect("/soon?screen=offers&from=me");
  const supabase = await createUserClient();
  const [recent, applications, { problem }] = await Promise.all([
    loadRecentSearches(supabase),
    loadApplications(supabase),
    searchParams,
  ]);
  return (
    <>
      <OffersHome
        base="/offers"
        recent={recent}
        applications={applications}
        brokerLine={BROKER_LINE}
        problem={problem ? PROBLEMS[problem] : undefined}
        note={
          getConfig().environment === "test" ? (
            <p className="px-1 text-[13px] leading-relaxed text-muted">
              Test build: every partner and offer here is an example. No real lender is involved.
            </p>
          ) : undefined
        }
      />
      <TabBar active="offers" hrefFor={(t: TabId) => appTabHref(t)} />
    </>
  );
}
