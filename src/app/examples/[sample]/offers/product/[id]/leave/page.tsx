import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LeaveView } from "@/components/offers/LeaveView";
import { handoffConsentText } from "@/content/legal";
import { exampleContext, productFor } from "@/server/offer-pages";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "You're leaving Cashara (example)" };

type Props = {
  params: Promise<{ sample: string; id: string }>;
  searchParams: Promise<{ amount?: string; term?: string }>;
};

/** On the examples, Continue records nothing and goes to the example lender page. */
export default async function ExampleLeavePage({ params, searchParams }: Props) {
  const [{ sample, id }, q] = await Promise.all([params, searchParams]);
  const ctx = await exampleContext(sample);
  if (!ctx) notFound();
  const found = await productFor(ctx.client, id, ctx.profile, q);
  if (!found) notFound();
  const partner = found.product.partner.name;
  const short = partner.replace(/\s*\(example\)$/, "");
  const qs = `?amount=${found.amount}${found.term ? `&term=${found.term}` : ""}`;
  return (
    <LeaveView
      partner={short}
      product={found.product.name}
      cost={found.cost}
      consentText={handoffConsentText({ partner, product: found.product.name })}
      back={`/examples/${ctx.user.slug}/offers/product/${id}${qs}`}
    >
      <Link
        href={`/offers/example-lender?ref=CSH-EXAMPLE001&from=${ctx.user.slug}`}
        className="flex min-h-[58px] w-full items-center justify-center rounded-full bg-brand px-6 text-[17px] font-extrabold text-ink"
      >
        Continue to {short} ↗
      </Link>
      <p className="text-center text-[13px] text-muted">Example: nothing is recorded or shared.</p>
    </LeaveView>
  );
}
