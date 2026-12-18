import { getFeatures } from "@/server/features";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Icon } from "@/components/Icon";
import { SearchFlow } from "@/components/offers/SearchFlow";
import { getMessages } from "@/server/i18n";
import { CATEGORY_SEARCH, isOfferCategory } from "@/domain/offers/search";
import { requireUser } from "@/server/session";
import { searchOffers } from "../actions";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ category: string }>;
  searchParams: Promise<{ purpose?: string; amount?: string; term?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const m = await getMessages();
  return {
    title: isOfferCategory(category)
      ? m.offerWords.categories[category].label
      : m.offerPages.metaOffers,
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  await requireUser();
  if (!(await getFeatures()).offers) redirect("/soon?screen=offers&from=me");
  const [{ category }, q] = await Promise.all([params, searchParams]);
  if (!isOfferCategory(category)) notFound();
  const config = CATEGORY_SEARCH[category];
  const all = await getMessages();
  const amountIsChip = config.amounts.includes(Number(q.amount));
  return (
    <main className="flex flex-col gap-3 px-5 pt-3 pb-12">
      <Link
        href="/offers"
        aria-label={all.offerPages.backToOffers}
        className="-ml-2 flex size-11 items-center justify-center rounded-full"
      >
        <Icon name="back" size={22} />
      </Link>
      <SearchFlow
        category={category}
        action={searchOffers.bind(null, { category, sample: null })}
        initial={{
          purpose: q.purpose ?? "",
          amount: q.amount ? (amountIsChip ? q.amount : "other") : "",
          otherAmount: q.amount && !amountIsChip ? q.amount : "",
          term: q.term ?? "",
        }}
        base="/offers"
        brokerLine={all.offerPages.brokerLine}
        m={all.offerSearch}
        card={all.offerCard}
        words={all.offerWords}
        goalButton
      />
    </main>
  );
}
