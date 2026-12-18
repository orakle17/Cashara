import { getFeatures } from "@/server/features";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ProductView } from "@/components/offers/ProductView";
import { getMessages } from "@/server/i18n";
import { fitProfile } from "@/domain/offers/eligibility";
import { productFor } from "@/server/offer-pages";
import { loadChecks } from "@/server/preapproval";
import { loadLatestReport } from "@/server/reports";
import { requireUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).offerPages.detailsMeta };
}

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ amount?: string; term?: string }>;
};

export default async function ProductPage({ params, searchParams }: Props) {
  const user = await requireUser();
  if (!(await getFeatures()).offers) redirect("/soon?screen=offers&from=me");
  const [{ id }, q] = await Promise.all([params, searchParams]);
  const supabase = await createUserClient();
  const stored = await loadLatestReport(supabase, user.id);
  const found = await productFor(
    supabase,
    id,
    fitProfile(stored?.status === "found" ? stored.report : null),
    q,
  );
  if (!found) notFound();
  const qs = `?amount=${found.amount}${found.term ? `&term=${found.term}` : ""}`;
  const canCheck = !!found.product.preapproval && (await getFeatures()).preapproval;
  const check = canCheck ? ((await loadChecks(supabase)).get(id) ?? null) : null;
  return (
    <ProductView
      product={found.product}
      cost={found.cost}
      fit={found.fit}
      back={
        found.product.category === "credit_builder" ? "/build" : `/offers/${found.product.category}`
      }
      applyHref={found.product.applyUrl ? `/offers/product/${id}/leave${qs}` : null}
      brokerLine={(await getMessages()).offerPages.brokerLine}
      check={check}
      checkHref={canCheck ? `/offers/product/${id}/check${qs}` : null}
    />
  );
}
