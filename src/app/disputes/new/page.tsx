import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { DRAFT_LABEL, disputeConsentText, disputeConsentVersion } from "@/content/legal";
import { REASONS, type RecordKind } from "@/domain/disputes/reasons";
import { recordTitle } from "@/domain/disputes/record";
import { identityNumberInfo } from "@/lib/identity-number";
import { getConfig } from "@/server/adapters";
import { hasIdentityNumber, loadIdType, loadRecord } from "@/server/disputes";
import { requireUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";
import { raiseDispute } from "../actions";
import { DisputeForm } from "./DisputeForm";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Start a dispute" };

type Props = { searchParams: Promise<{ account?: string; search?: string }> };

export default async function NewDisputePage({ searchParams }: Props) {
  await requireUser();
  const { account, search } = await searchParams;
  const kind: RecordKind = search ? "search" : "account";
  const id = search ?? account ?? "";
  const supabase = await createUserClient();
  const [record, idType, byNumber] = await Promise.all([
    loadRecord(supabase, kind, id),
    loadIdType(supabase),
    hasIdentityNumber(supabase),
  ]);
  if (!record) notFound();
  const { title, sub } = recordTitle(record);
  const back = `/report?tab=${kind === "search" ? "searches" : "accounts"}&open=${record.id}`;

  return (
    <main className="flex flex-col gap-4 px-5 pt-3 pb-10">
      <Link
        href={back}
        aria-label="Back to your report"
        className="-ml-2 flex size-11 items-center justify-center rounded-full"
      >
        <Icon name="back" size={22} />
      </Link>
      <h1 className="text-[32px] leading-[1.1] font-extrabold tracking-[-1px]">
        Something wrong on your report?
      </h1>
      <p className="text-base leading-relaxed text-muted">
        Tell us what&apos;s wrong. We&apos;ll write to CRC for you and show you each step here.
        It&apos;s free.
      </p>
      <section className="flex flex-col gap-0.5 rounded-[22px] bg-peach p-[18px]">
        <span className="text-xs font-extrabold tracking-wide text-[#5a2a10] uppercase">
          The record
        </span>
        <span className="text-[17px] font-extrabold">{title}</span>
        <span className="text-sm text-[#5a2a10]">{sub}</span>
      </section>
      <DisputeForm
        action={raiseDispute.bind(null, kind, record.id)}
        reasons={REASONS[kind]}
        idName={identityNumberInfo(idType).short}
        consentText={disputeConsentText(idType, disputeConsentVersion(byNumber))}
        draftLabel={DRAFT_LABEL}
        testBuild={getConfig().providers.bureau === "mock"}
      />
    </main>
  );
}
