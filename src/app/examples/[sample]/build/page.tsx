import type { Metadata } from "next";
import { say } from "@/i18n";
import { getMessages } from "@/server/i18n";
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
  const m = await getMessages();
  return {
    title: user
      ? say(m.examples.titled, { page: m.build.metaTitle, name: user.firstName })
      : m.build.metaTitle,
  };
}

export default async function ExampleBuildPage({ params }: Props) {
  const { sample } = await params;
  const user = findSampleUser(sample);
  if (!user) notFound();
  const [ctx, all] = await Promise.all([exampleContext(sample), getMessages()]);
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
        heading={buildHeading(profile, all.build)}
        progress={buildProgress(profile, user.goal, all.goals)}
        builder={builder}
        starters={starters}
        offersBase={`/examples/${user.slug}/offers`}
        waitlist={<p className="text-[13px] text-muted">{all.examples.noWaitlist}</p>}
        note={
          <p className="px-1 text-[13px] leading-relaxed text-muted">
            {say(all.examples.buildNote, { name: user.firstName })}
          </p>
        }
      />
      <TabBar active="build" hrefFor={(t: TabId) => exampleTabHref(user.slug, t)} />
    </>
  );
}
