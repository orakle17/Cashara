import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { DRAFT_LABEL, PRIVACY_NOTICE_VERSION, privacyNotice } from "@/content/legal";
import { en } from "@/i18n/en";
import { getConfig } from "@/server/adapters";
import { getMessages } from "@/server/i18n";

export const metadata: Metadata = { title: "Privacy notice" };

export default async function PrivacyPage() {
  const sections = privacyNotice(getConfig().identityNumber);
  const all = await getMessages();
  return (
    <main className="flex flex-col gap-5 px-5 pt-3 pb-12">
      <Link
        href="/"
        aria-label={all.common.back}
        className="-ml-2 flex size-11 items-center justify-center rounded-full"
      >
        <Icon name="back" size={22} />
      </Link>
      <div className="flex flex-col gap-2">
        <h1 className="text-[32px] leading-[1.1] font-extrabold tracking-[-1px]">Privacy notice</h1>
        <p className="self-start rounded-lg bg-lemon px-2.5 py-1 text-xs font-extrabold">
          {DRAFT_LABEL} · {PRIVACY_NOTICE_VERSION}
        </p>
        {all.language.consentNote !== en.language.consentNote && (
          <p className="text-sm text-muted">{all.language.consentNote}</p>
        )}
      </div>
      {sections.map((section) => (
        <section key={section.heading} className="flex flex-col gap-2 rounded-[24px] bg-card p-5">
          <h2 className="text-lg font-extrabold">{section.heading}</h2>
          {section.body.map((line) => (
            <p key={line} className="text-[15px] leading-relaxed text-muted-strong">
              {line}
            </p>
          ))}
        </section>
      ))}
    </main>
  );
}
