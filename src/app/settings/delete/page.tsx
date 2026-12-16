import type { Metadata } from "next";
import { requireUser } from "@/server/session";
import { SettingsShell } from "../Shell";
import { SendCodeForm } from "./forms";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Delete my account" };

const GOES = [
  "Your name, phone number and identity check",
  "Your credit reports, including the copy we keep locked",
  "Your score history, goals, tips and feedback",
  "Your disputes and notifications",
];

const STAYS = [
  "A record of the consents you gave, with your name and phone number removed, so we can show what was agreed. How long we keep it is still being confirmed with our lawyer.",
  "A log of what the Cashara team did, which doesn't include your report.",
];

export default async function DeleteAccountPage() {
  await requireUser();
  return (
    <SettingsShell
      back="/settings"
      backLabel="Back to Settings"
      title="Delete my account"
      intro="This can't be undone. You can sign up again later, but you'll start from the beginning."
    >
      <section className="flex flex-col gap-2 rounded-3xl bg-card p-4">
        <h2 className="text-[17px] font-extrabold">What we delete</h2>
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm leading-relaxed">
          {GOES.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>
      <section className="flex flex-col gap-2 rounded-3xl bg-card p-4">
        <h2 className="text-[17px] font-extrabold">What we keep</h2>
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm leading-relaxed">
          {STAYS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>
      <section className="flex flex-col gap-1.5 rounded-3xl bg-lemon p-4">
        <h2 className="text-[17px] font-extrabold">If you have a dispute</h2>
        <p className="text-sm leading-relaxed">
          Disputes we haven&apos;t sent yet are withdrawn. If one is already with CRC, CRC will
          finish checking it, but we won&apos;t be able to tell you the result.
        </p>
      </section>
      <p className="text-sm leading-relaxed text-muted">
        Your credit report itself stays with CRC: deleting Cashara doesn&apos;t change it. Want a
        copy of your data first? Download it from Settings, then Your data.
      </p>
      <SendCodeForm />
    </SettingsShell>
  );
}
