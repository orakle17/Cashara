import { getFeatures } from "@/server/features";
import type { Metadata } from "next";
import { say } from "@/i18n";
import { getMessages } from "@/server/i18n";
import { notFound, redirect } from "next/navigation";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { LeaveView } from "@/components/offers/LeaveView";
import { handoffConsentText } from "@/content/legal";
import { fitProfile } from "@/domain/offers/eligibility";
import { productFor } from "@/server/offer-pages";
import { loadLatestReport } from "@/server/reports";
import { requireUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";
import { goToPartner } from "../../../actions";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).offerPages.leaveMeta };
}

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ amount?: string; term?: string }>;
};

export default async function LeavePage({ params, searchParams }: Props) {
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
  if (!found?.product.applyUrl) notFound();
  const partner = found.product.partner.name;
  const m = (await getMessages()).offerPages;
  const qs = `?amount=${found.amount}${found.term ? `&term=${found.term}` : ""}`;
  return (
    <LeaveView
      partner={partner.replace(/\s*\(example\)$/, "")}
      product={found.product.name}
      cost={found.cost}
      consentText={handoffConsentText({ partner, product: found.product.name })}
      back={`/offers/product/${id}${qs}`}
    >
      <form action={goToPartner.bind(null, id, found.amount, found.term)}>
        <SubmitButton pendingText={m.opening}>
          {say(m.continueTo, { partner: partner.replace(/\s*\(example\)$/, "") })}
        </SubmitButton>
      </form>
    </LeaveView>
  );
}
