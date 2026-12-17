import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BuildView } from "@/components/build/BuildView";
import { TabBar, type TabId } from "@/components/TabBar";
import { buildHeading, buildProgress } from "@/domain/build/build";
import { exampleTabHref } from "@/lib/tabs";
import { buildOffers } from "@/server/build";
import { exampleContext } from "@/server/offer-pages";
import { loadProducts } from "@/server/offers";
import { findSampleUser } from "@/server/sample-users";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ sample: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const user = findSampleUser((await params).sample);
  return { title: user ? `Build credit · ${user.firstName} (example)` : "Build credit" };
}

export default async function ExampleBuildPage({ params }: Props) {
  const { sample } = await params;
  const user = findSampleUser(sample);
  if (!user) notFound();
  const ctx = await exampleContext(sample);
  const profile = ctx?.profile ?? {
    hasFile: false,
    score: null,
    onTimeMonths: 0,
    late12m: 0,
    unpaidAccounts: 0,
    recordsToCheck: 0,
  };
  const { builder, starters } = ctx
    ? buildOffers(await loadProducts(ctx.client), profile)
    : { builder: null, starters: [] };
  return (
    <>
      <BuildView
        heading={buildHeading(profile)}
        progress={buildProgress(profile, user.goal)}
        builder={builder}
        starters={starters}
        offersBase={`/examples/${user.slug}/offers`}
        waitlist={
          <p className="text-[13px] text-muted">
            Example: the waiting list isn&apos;t available here.
          </p>
        }
        note={
          <p className="px-1 text-[13px] leading-relaxed text-muted">
            Example: {user.firstName} isn&apos;t a real person, and the credit builder and offers
            here are examples.
          </p>
        }
      />
      <TabBar active="build" hrefFor={(t: TabId) => exampleTabHref(user.slug, t)} />
    </>
  );
}
