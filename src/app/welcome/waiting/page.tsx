import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { SignOutButton } from "@/components/SignOutButton";
import { formatDate } from "@/lib/format";
import { isInProgress, loadLatestUpload } from "@/server/pilot";
import { requireUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";
import { signOut } from "../../sign-in/actions";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "We're reading your report" };

export default async function WaitingPage() {
  await requireUser();
  const upload = await loadLatestUpload(await createUserClient());
  if (!upload || upload.status === "withdrawn") redirect("/welcome/identity");
  if (upload.status === "published") redirect("/home");

  if (upload.status === "needs_new_file") {
    return (
      <AuthShell title="We need a new copy of your report">
        <section className="flex flex-col gap-1.5 rounded-[18px] bg-peach p-4">
          <p className="text-[15px] font-extrabold">What our team said</p>
          <p className="text-sm leading-relaxed text-[#5a2a10]">{upload.message}</p>
        </section>
        <Link
          href="/welcome/upload"
          className="flex min-h-[58px] w-full items-center justify-center rounded-full bg-brand px-6 text-[17px] font-extrabold text-ink"
        >
          Upload it again
        </Link>
        <SignOutButton action={signOut} />
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="We're reading your report"
      intro={`You shared it on ${formatDate(upload.createdAt)}. Our team is adding it to Cashara.`}
    >
      <ol className="flex flex-col rounded-[18px] bg-page px-4 py-1">
        {[
          ["We've got your report", "It's stored locked, and only our team can open it."],
          [
            "Our team types it in, and a second person checks it",
            "This usually takes up to 2 working days.",
          ],
          ["You see your report and tips here", "Open Cashara again then. Nothing else to do."],
        ].map(([title, text], i, all) => (
          <li
            key={title}
            className={`flex items-start gap-3 py-3 ${i < all.length - 1 ? "border-b border-divider" : ""}`}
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
          Changed your mind? You can withdraw your consent in{" "}
          <Link href="/settings/consents" className="font-extrabold text-brand-text underline">
            Settings
          </Link>
          , and we&apos;ll delete the file.
        </p>
      )}
      <SignOutButton action={signOut} />
    </AuthShell>
  );
}
