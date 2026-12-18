import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { NoFileSection, ScoreSection } from "@/components/home/HomeContent";
import { NextMoves } from "@/components/home/NextMoves";
import { Icon } from "@/components/Icon";
import { OfflineNotice } from "@/components/OfflineNotice";
import { SignOutButton } from "@/components/SignOutButton";
import { GuidesCard } from "@/components/guides/GuidesCard";
import { TabBar, type TabId } from "@/components/TabBar";
import { appTabHref } from "@/lib/tabs";
import { getConfig } from "@/server/adapters";
import { StoppedUpdating } from "@/components/StoppedUpdating";
import { unreadDisputeUpdates } from "@/server/disputes";
import { unreadCount } from "@/server/notifications";
import { isInProgress, loadLatestUpload } from "@/server/pilot";
import { hasCurrentReportConsent } from "@/server/privacy";
import { loadLatestReport } from "@/server/reports";
import { requireUser } from "@/server/session";
import { createAdminClient } from "@/server/supabase/admin";
import { createUserClient } from "@/server/supabase/server";
import { loadTips, rebuildTips, tipsAreCurrent } from "@/server/tips";
import { signOut } from "../sign-in/actions";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Home" };

export default async function HomePage() {
  const user = await requireUser();
  const supabase = await createUserClient();
  const [stored, profile, disputeUpdates, reportConsent, upload, unread] = await Promise.all([
    loadLatestReport(supabase, user.id),
    supabase.from("profiles").select("full_name").eq("user_id", user.id).maybeSingle(),
    unreadDisputeUpdates(supabase),
    hasCurrentReportConsent(supabase),
    loadLatestUpload(supabase),
    unreadCount(supabase),
  ]);
  if (!stored) redirect("/welcome/identity");
  if (!(await tipsAreCurrent(supabase, user.id))) {
    await rebuildTips(createAdminClient(), user.id).catch(() => undefined);
  }
  const saved = await loadTips(supabase, user.id);

  const firstName = profile.data?.full_name?.split(" ")[0] ?? "there";
  const hrefFor = (t: TabId) => appTabHref(t);

  const dated = stored.status === "found" ? stored.report.pulledAt : stored.checkedAt;

  return (
    <>
      <OfflineNotice savedAt={dated} />
      <main className="flex flex-col gap-5 px-4 pb-32">
        <h1 className="sr-only">Home</h1>
        <header className="flex h-[60px] items-center justify-between pl-1">
          <Link
            href="/settings"
            prefetch={false}
            aria-label={`Hi, ${firstName}. Open Settings`}
            className="-ml-1 flex min-h-11 items-center gap-2.5 rounded-full pr-2 pl-1"
          >
            <span
              className="flex size-10 items-center justify-center rounded-full bg-lilac text-base font-extrabold"
              aria-hidden="true"
            >
              {firstName[0]?.toUpperCase()}
            </span>
            <span className="text-[17px] font-extrabold" aria-hidden="true">
              Hi, {firstName}
            </span>
          </Link>
          <Link
            href="/notifications"
            prefetch={false}
            aria-label={unread ? `Notifications, ${unread} new` : "Notifications"}
            className="relative flex size-11 items-center justify-center rounded-full bg-card"
          >
            <Icon name="bell" size={20} />
            {unread > 0 && (
              <span
                aria-hidden="true"
                className="absolute -top-0.5 -right-0.5 flex min-w-5 items-center justify-center rounded-full bg-status-action px-1 text-[11px] font-extrabold text-white"
              >
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </Link>
        </header>

        {!reportConsent && <StoppedUpdating />}

        {upload && (isInProgress(upload.status) || upload.status === "needs_new_file") && (
          <Link
            href={upload.status === "needs_new_file" ? "/welcome/waiting" : "/settings"}
            prefetch={false}
            className={`flex min-h-16 flex-col justify-center rounded-[22px] px-4 py-3 ${upload.status === "needs_new_file" ? "bg-peach" : "bg-sky"}`}
          >
            <span className="text-[15px] font-extrabold">
              {upload.status === "needs_new_file"
                ? "We need a new copy of the report you shared"
                : "We're reading the newer report you shared"}
            </span>
            <span className="text-[13px]">
              {upload.status === "needs_new_file"
                ? "Tap to see why"
                : "Your report here updates once our team has checked it."}
            </span>
          </Link>
        )}

        {disputeUpdates > 0 && (
          <Link
            href="/report?tab=disputes"
            prefetch={false}
            className="flex min-h-16 items-center gap-3 rounded-[22px] bg-lilac px-4 py-3"
          >
            <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-violet" />
            <span className="flex grow flex-col">
              <span className="text-[15px] font-extrabold">Your dispute has an update</span>
              <span className="text-[13px] text-[#3a2a8c]">Tap to see the latest step</span>
            </span>
            <Icon name="chevron" size={18} strokeWidth={2.4} />
          </Link>
        )}

        {stored.status === "found" ? (
          <ScoreSection report={stored.report} reportHref="/report">
            <NextMoves tips={saved?.tips ?? []} tipsHref="/tips" />
          </ScoreSection>
        ) : (
          <>
            <NoFileSection startHref="/build" checkedAt={stored.checkedAt} />
            <NextMoves tips={saved?.tips ?? []} tipsHref="/tips" />
          </>
        )}

        <GuidesCard />

        {getConfig().providers.bureau === "mock" && (
          <p className="px-1 text-[13px] leading-relaxed text-muted">
            Test build: this report is example data from the credit bureau mock, not your real
            record.
          </p>
        )}
        <SignOutButton action={signOut} />
      </main>
      <TabBar active="home" hrefFor={hrefFor} />
    </>
  );
}
