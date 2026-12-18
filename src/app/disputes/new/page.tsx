import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { DRAFT_LABEL, disputeConsentText, disputeConsentVersion } from "@/content/legal";
import { reasonsFor, type RecordKind } from "@/domain/disputes/reasons";
import { recordTitle } from "@/domain/disputes/record";
import { identityNumberInfo } from "@/lib/identity-number";
import { getConfig } from "@/server/adapters";
import { getMessages } from "@/server/i18n";
import { hasIdentityNumber, loadIdType, loadRecord } from "@/server/disputes";
import { requireUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";
import { raiseDispute } from "../actions";
import { en } from "@/i18n/en";
import { DisputeForm } from "./DisputeForm";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).disputeForm.metaTitle };
}

type Props = { searchParams: Promise<{ account?: string; search?: string }> };

export default async function NewDisputePage({ searchParams }: Props) {
  await requireUser();
  const { account, search } = await searchParams;
  const kind: RecordKind = search ? "search" : "account";
  const id = search ?? account ?? "";
  const supabase = await createUserClient();
  const [record, idType, byNumber, all] = await Promise.all([
    loadRecord(supabase, kind, id),
    loadIdType(supabase),
    hasIdentityNumber(supabase),
    getMessages(),
  ]);
  const m = all.disputeForm;
  if (!record) notFound();
  const { title, sub } = recordTitle(record, all.disputes, all.report);
  const back = `/report?tab=${kind === "search" ? "searches" : "accounts"}&open=${record.id}`;

  return (
    <main className="flex flex-col gap-4 px-5 pt-3 pb-10">
      <Link
        href={back}
        aria-label={m.backAria}
        className="-ml-2 flex size-11 items-center justify-center rounded-full"
      >
        <Icon name="back" size={22} />
      </Link>
      <h1 className="text-[32px] leading-[1.1] font-extrabold tracking-[-1px]">{m.title}</h1>
      <p className="text-base leading-relaxed text-muted">{m.intro}</p>
      <section className="flex flex-col gap-0.5 rounded-[22px] bg-peach p-[18px]">
        <span className="text-xs font-extrabold tracking-wide text-[#5a2a10] uppercase">
          {m.theRecord}
        </span>
        <span className="text-[17px] font-extrabold">{title}</span>
        <span className="text-sm text-[#5a2a10]">{sub}</span>
      </section>
      <DisputeForm
        action={raiseDispute.bind(null, kind, record.id)}
        reasons={reasonsFor(all.disputes)[kind]}
        m={m}
        consentNote={all.language.consentNote}
        showConsentNote={all.language.consentNote !== en.language.consentNote}
        idName={identityNumberInfo(idType).short}
        consentText={disputeConsentText(idType, disputeConsentVersion(byNumber))}
        draftLabel={DRAFT_LABEL}
        testBuild={getConfig().providers.bureau === "mock"}
      />
    </main>
  );
}
