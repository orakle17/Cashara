import type { Metadata } from "next";
import { say } from "@/i18n";
import { getMessages } from "@/server/i18n";
import { notFound } from "next/navigation";
import { ProductView } from "@/components/offers/ProductView";
import { exampleContext, productFor } from "@/server/offer-pages";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  const m = await getMessages();
  return { title: say(m.examples.exampleSuffix, { title: m.offerPages.detailsMeta }) };
}

type Props = {
  params: Promise<{ sample: string; id: string }>;
  searchParams: Promise<{ amount?: string; term?: string }>;
};

export default async function ExampleProductPage({ params, searchParams }: Props) {
  const [{ sample, id }, q] = await Promise.all([params, searchParams]);
  const ctx = await exampleContext(sample);
  if (!ctx) notFound();
  const found = await productFor(ctx.client, id, ctx.profile, q);
  if (!found) notFound();
  const base = `/examples/${ctx.user.slug}/offers`;
  const qs = `?amount=${found.amount}${found.term ? `&term=${found.term}` : ""}`;
  return (
    <ProductView
      product={found.product}
      cost={found.cost}
      fit={found.fit}
      back={
        found.product.category === "credit_builder"
          ? `/examples/${ctx.user.slug}/build`
          : `${base}/${found.product.category}`
      }
      applyHref={`${base}/product/${id}/leave${qs}`}
      brokerLine={(await getMessages()).offerPages.brokerLine}
    />
  );
}
