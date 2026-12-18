import type { Metadata } from "next";
import { getMessages } from "@/server/i18n";
import { requireUser } from "@/server/session";
import { SettingsShell } from "../Shell";
import { SendCodeForm } from "./forms";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).deleteScreen.metaTitle };
}

export default async function DeleteAccountPage() {
  await requireUser();
  const all = await getMessages();
  const m = all.deleteScreen;
  return (
    <SettingsShell
      back="/settings"
      backLabel={all.settings.backToSettings}
      title={m.title}
      intro={m.intro}
    >
      <section className="flex flex-col gap-2 rounded-3xl bg-card p-4">
        <h2 className="text-[17px] font-extrabold">{m.goesTitle}</h2>
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm leading-relaxed">
          {m.goes.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>
      <section className="flex flex-col gap-2 rounded-3xl bg-card p-4">
        <h2 className="text-[17px] font-extrabold">{m.staysTitle}</h2>
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm leading-relaxed">
          {m.stays.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>
      <section className="flex flex-col gap-1.5 rounded-3xl bg-lemon p-4">
        <h2 className="text-[17px] font-extrabold">{m.disputeTitle}</h2>
        <p className="text-sm leading-relaxed">{m.disputeBody}</p>
      </section>
      <p className="text-sm leading-relaxed text-muted">{m.reportStays}</p>
      <SendCodeForm m={m} />
    </SettingsShell>
  );
}
