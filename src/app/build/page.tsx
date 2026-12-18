import type { Metadata } from "next";
import { BuildView } from "@/components/build/BuildView";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { TabBar, type TabId } from "@/components/TabBar";
import { buildHeading, buildProgress } from "@/domain/build/build";
import { fitProfile } from "@/domain/offers/eligibility";
import { appTabHref } from "@/lib/tabs";
import { getConfig } from "@/server/adapters";
import { getFeatures } from "@/server/features";
import { buildOffers } from "@/server/build";
import { loadProducts } from "@/server/offers";
import { loadLatestReport } from "@/server/reports";
import { requireUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";
import { loadActiveGoal } from "@/server/tips";
import { joinWaitlist, leaveWaitlist } from "./actions";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Build credit" };

export default async function BuildPage() {
  const user = await requireUser();
  const supabase = await createUserClient();
  const features = await getFeatures();
  const [stored, goal, products, onList] = await Promise.all([
    loadLatestReport(supabase, user.id),
    loadActiveGoal(supabase, user.id),
    features.credit_builder || features.offers ? loadProducts(supabase) : Promise.resolve([]),
    supabase.from("credit_builder_waitlist").select("id").maybeSingle(),
  ]);
  const profile = fitProfile(stored?.status === "found" ? stored.report : null);
  const all = buildOffers(products, profile);
  const builder = features.credit_builder ? all.builder : null;
  const starters = features.offers ? all.starters : [];
  return (
    <>
      <BuildView
        heading={buildHeading(profile)}
        progress={buildProgress(profile, goal)}
        builder={builder}
        starters={starters}
        offersBase="/offers"
        waitlist={
          onList.data ? (
            <form action={leaveWaitlist} className="flex flex-col gap-2">
              <p className="rounded-xl bg-mint-light px-3 py-2 text-sm font-semibold">
                You&apos;re on the list. We&apos;ll tell you here in Cashara when one is ready.
              </p>
              <button
                type="submit"
                className="flex min-h-11 items-center self-start text-sm font-extrabold text-muted-strong"
              >
                Take me off the list
              </button>
            </form>
          ) : (
            <form action={joinWaitlist}>
              <SubmitButton pendingText="Adding you…">Tell me when it&apos;s ready</SubmitButton>
            </form>
          )
        }
        note={
          getConfig().environment === "test" ? (
            <p className="px-1 text-[13px] leading-relaxed text-muted">
              Test build: the credit builder and starter offers here are examples.
            </p>
          ) : undefined
        }
      />
      <TabBar active="build" hrefFor={(t: TabId) => appTabHref(t)} />
    </>
  );
}
