import type { Metadata } from "next";
import { say } from "@/i18n";
import { getMessages } from "@/server/i18n";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { SearchFlow } from "@/components/offers/SearchFlow";
import { searchOffers } from "@/app/offers/actions";
import { isOfferCategory } from "@/domain/offers/search";
import { findSampleUser } from "@/server/sample-users";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ sample: string; category: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const m = await getMessages();
  return {
    title: isOfferCategory(category)
      ? say(m.examples.exampleSuffix, { title: m.offerWords.categories[category].label })
      : m.offerPages.metaOffers,
  };
}

export default async function ExampleCategoryPage({ params }: Props) {
  const { sample, category } = await params;
  const user = findSampleUser(sample);
  if (!user || !isOfferCategory(category)) notFound();
  const all = await getMessages();
  return (
    <main className="flex flex-col gap-3 px-5 pt-3 pb-12">
      <Link
        href={`/examples/${user.slug}/offers`}
        aria-label={all.offerPages.backToOffers}
        className="-ml-2 flex size-11 items-center justify-center rounded-full"
      >
        <Icon name="back" size={22} />
      </Link>
      <p className="rounded-[18px] bg-violet-light px-4 py-2.5 text-[13px] font-semibold">
        {say(all.examples.searchingAs, { name: user.firstName })}
      </p>
      <SearchFlow
        category={category}
        action={searchOffers.bind(null, { category, sample: user.slug })}
        initial={{}}
        base={`/examples/${user.slug}/offers`}
        brokerLine={all.offerPages.brokerLine}
        m={all.offerSearch}
        card={all.offerCard}
        words={all.offerWords}
      />
    </main>
  );
}
