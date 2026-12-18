import type { Metadata } from "next";
import { BuildView } from "@/components/build/BuildView";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { TabBar, type TabId } from "@/components/TabBar";
import { buildHeading, buildProgress } from "@/domain/build/build";
import { fitProfile } from "@/domain/offers/eligibility";
import { appTabHref } from "@/lib/tabs";
import { getConfig } from "@/server/adapters";
import { getFeatures } from "@/server/features";
import { getMessages } from "@/server/i18n";
import { buildOffers } from "@/server/build";
import { loadProducts } from "@/server/offers";
import { loadLatestReport } from "@/server/reports";
import { requireUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";
import { loadActiveGoal } from "@/server/tips";
import { joinWaitlist, leaveWaitlist } from "./actions";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).build.metaTitle };
}

export default async function BuildPage() {
  const user = await requireUser();
  const supabase = await createUserClient();
  const [features, words] = await Promise.all([getFeatures(), getMessages()]);
  const m = words.build;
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
        heading={buildHeading(profile, m)}
        progress={buildProgress(profile, goal, words.goals)}
        builder={builder}
        starters={starters}
        offersBase="/offers"
        waitlist={
          onList.data ? (
            <form action={leaveWaitlist} className="flex flex-col gap-2">
              <p className="rounded-xl bg-mint-light px-3 py-2 text-sm font-semibold">{m.onList}</p>
              <button
                type="submit"
                className="flex min-h-11 items-center self-start text-sm font-extrabold text-muted-strong"
              >
                {m.leaveList}
              </button>
            </form>
          ) : (
            <form action={joinWaitlist}>
              <SubmitButton pendingText={m.adding}>{m.tellMe}</SubmitButton>
            </form>
          )
        }
        note={
          getConfig().environment === "test" ? (
            <p className="px-1 text-[13px] leading-relaxed text-muted">{m.testBuild}</p>
          ) : undefined
        }
      />
      <TabBar active="build" hrefFor={(t: TabId) => appTabHref(t)} />
    </>
  );
}
