import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { SignOutButton } from "@/components/SignOutButton";
import { say } from "@/i18n";
import { formatDate } from "@/lib/format";
import { getMessages } from "@/server/i18n";
import { isInProgress, loadLatestUpload } from "@/server/pilot";
import { requireUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";
import { signOut } from "../../sign-in/actions";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).waiting.metaTitle };
}

export default async function WaitingPage() {
  await requireUser();
  const upload = await loadLatestUpload(await createUserClient());
  if (!upload || upload.status === "withdrawn") redirect("/welcome/identity");
  if (upload.status === "published") redirect("/home");
  const all = await getMessages();
  const m = all.waiting;

  if (upload.status === "needs_new_file") {
    return (
      <AuthShell title={m.newCopyTitle}>
        <section className="flex flex-col gap-1.5 rounded-[18px] bg-peach p-4">
          <p className="text-[15px] font-extrabold">{m.teamSaid}</p>
          <p className="text-sm leading-relaxed text-[#5a2a10]">{upload.message}</p>
        </section>
        <Link
          href="/welcome/upload"
          className="flex min-h-[58px] w-full items-center justify-center rounded-full bg-brand px-6 text-[17px] font-extrabold text-ink"
        >
          {m.uploadAgain}
        </Link>
        <SignOutButton action={signOut} label={all.common.signOut} />
      </AuthShell>
    );
  }

  return (
    <AuthShell title={m.title} intro={say(m.intro, { date: formatDate(upload.createdAt) })}>
      <ol className="flex flex-col rounded-[18px] bg-page px-4 py-1">
        {m.steps.map(([title, text], i, steps) => (
          <li
            key={title}
            className={`flex items-start gap-3 py-3 ${i < steps.length - 1 ? "border-b border-divider" : ""}`}
          >
            <span
              aria-hidden="true"
              className={`flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${i === 0 ? "bg-brand text-ink" : "bg-mint-light text-brand-text"}`}
            >
              {i === 0 ? "✓" : i + 1}
            </span>
            <span className="flex flex-col">
              <span className="text-[15px] font-extrabold">{title}</span>
              <span className="text-[13px] leading-snug text-muted">{text}</span>
            </span>
          </li>
        ))}
      </ol>
      {isInProgress(upload.status) && (
        <p className="text-sm leading-relaxed text-muted">
          {m.changedMind}{" "}
          <Link href="/settings/consents" className="font-extrabold text-brand-text underline">
            {m.settings}
          </Link>
          {m.deleteFile}
        </p>
      )}
      <SignOutButton action={signOut} label={all.common.signOut} />
    </AuthShell>
  );
}
