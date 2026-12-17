import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { SearchFlow } from "@/components/offers/SearchFlow";
import { searchOffers } from "@/app/offers/actions";
import { BROKER_LINE } from "@/content/legal";
import { CATEGORY_SEARCH, isOfferCategory } from "@/domain/offers/search";
import { findSampleUser } from "@/server/sample-users";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ sample: string; category: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  return {
    title: isOfferCategory(category) ? `${CATEGORY_SEARCH[category].label} (example)` : "Offers",
  };
}

export default async function ExampleCategoryPage({ params }: Props) {
  const { sample, category } = await params;
  const user = findSampleUser(sample);
  if (!user || !isOfferCategory(category)) notFound();
  return (
    <main className="flex flex-col gap-3 px-5 pt-3 pb-12">
      <Link
        href={`/examples/${user.slug}/offers`}
        aria-label="Back to offers"
        className="-ml-2 flex size-11 items-center justify-center rounded-full"
      >
        <Icon name="back" size={22} />
      </Link>
      <p className="rounded-[18px] bg-violet-light px-4 py-2.5 text-[13px] font-semibold">
        Example: searching as {user.firstName}, with example offers.
      </p>
      <SearchFlow
        category={category}
        action={searchOffers.bind(null, { category, sample: user.slug })}
        initial={{}}
        base={`/examples/${user.slug}/offers`}
        brokerLine={BROKER_LINE}
      />
    </main>
  );
}
