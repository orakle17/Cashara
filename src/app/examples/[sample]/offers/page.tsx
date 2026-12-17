import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OffersHome } from "@/components/offers/OffersHome";
import { TabBar, type TabId } from "@/components/TabBar";
import { BROKER_LINE } from "@/content/legal";
import { exampleTabHref } from "@/lib/tabs";
import { findSampleUser } from "@/server/sample-users";

type Props = { params: Promise<{ sample: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const user = findSampleUser((await params).sample);
  return { title: user ? `Offers · ${user.firstName} (example)` : "Offers" };
}

export default async function ExampleOffersPage({ params }: Props) {
  const user = findSampleUser((await params).sample);
  if (!user) notFound();
  return (
    <>
      <OffersHome
        base={`/examples/${user.slug}/offers`}
        recent={[]}
        applications={[]}
        brokerLine={BROKER_LINE}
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
