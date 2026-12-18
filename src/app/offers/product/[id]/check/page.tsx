import { getFeatures } from "@/server/features";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { DRAFT_LABEL, preapprovalConsentText } from "@/content/legal";
import { fitProfile } from "@/domain/offers/eligibility";
import { checkSends, showsOnReportText } from "@/domain/offers/preapproval";
import { identityNumberInfo } from "@/lib/identity-number";
import { getConfig } from "@/server/adapters";
import { loadIdType } from "@/server/disputes";
import { productFor } from "@/server/offer-pages";
import { loadLatestReport } from "@/server/reports";
import { requireUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";
import { runLenderCheck } from "../../../actions";
import { CheckForm } from "./CheckForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Check with the lender" };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ amount?: string; term?: string }>;
};

/** Before a lender's own check: who it's with, what's sent, and whether it shows on the report. */
export default async function CheckPage({ params, searchParams }: Props) {
  const user = await requireUser();
  if (!(await getFeatures()).preapproval) redirect("/offers");
  const [{ id }, q] = await Promise.all([params, searchParams]);
  const supabase = await createUserClient();
  const [stored, idType] = await Promise.all([
    loadLatestReport(supabase, user.id),
    loadIdType(supabase),
  ]);
  const found = await productFor(
    supabase,
    id,
    fitProfile(stored?.status === "found" ? stored.report : null),
    q,
  );
  if (!found?.product.preapproval) notFound();
  const partner = found.product.partner.name;
  const short = partner.replace(/\s*\(example\)$/, "");
  const idName = identityNumberInfo(idType).short;
  const sends = checkSends(found.product.preapproval.needsId, idName);
  const qs = `?amount=${found.amount}${found.term ? `&term=${found.term}` : ""}`;
  return (
    <main className="flex min-h-dvh flex-col gap-4 px-5 pt-10 pb-10">
      <h1 className="text-[30px] leading-[1.1] font-extrabold tracking-[-1px]">
        Check with {short}
      </h1>
      <p className="text-base leading-relaxed text-muted">
        {short} runs its own check and tells us if they&apos;re likely to accept you. It isn&apos;t
        an application, and they still make the final decision if you apply.
      </p>
      <section className="flex flex-col gap-2 rounded-3xl bg-card p-4">
        <h2 className="text-[17px] font-extrabold">What we send {short}</h2>
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm leading-relaxed">
          {sends.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <p className="text-sm font-semibold">
          {showsOnReportText(found.product.preapproval.showsOnReport, short)}
        </p>
      </section>
      <CheckForm
        action={runLenderCheck.bind(null, id, found.amount, found.term)}
        consentText={preapprovalConsentText({ partner, sends })}
        draftLabel={DRAFT_LABEL}
        needsId={found.product.preapproval.needsId}
        idLabel={`Your ${idName}`}
        partner={short}
        back={`/offers/product/${id}${qs}`}
        testBuild={getConfig().environment === "test"}
      />
    </main>
  );
}
