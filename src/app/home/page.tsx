import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { NoFileSection, ScoreSection } from "@/components/home/HomeContent";
import { NextMoves } from "@/components/home/NextMoves";
import { Icon } from "@/components/Icon";
import { OfflineNotice } from "@/components/OfflineNotice";
import { SignOutButton } from "@/components/SignOutButton";
import { TabBar, type TabId } from "@/components/TabBar";
import { getConfig } from "@/server/adapters";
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
  const [stored, profile] = await Promise.all([
    loadLatestReport(supabase, user.id),
    supabase.from("profiles").select("full_name").eq("user_id", user.id).maybeSingle(),
  ]);
  if (!stored) redirect("/welcome/identity");
  if (!(await tipsAreCurrent(supabase, user.id))) {
    await rebuildTips(createAdminClient(), user.id).catch(() => undefined);
  }
  const saved = await loadTips(supabase, user.id);

  const firstName = profile.data?.full_name?.split(" ")[0] ?? "there";
  const hrefFor = (tab: TabId) =>
    tab === "home"
      ? "/home"
      : tab === "report" || tab === "tips"
        ? `/${tab}`
        : `/soon?screen=${tab}&from=me`;

  const dated = stored.status === "found" ? stored.report.pulledAt : stored.checkedAt;

  return (
    <>
      <OfflineNotice savedAt={dated} />
      <main className="flex flex-col gap-5 px-4 pb-32">
        <header className="flex h-[60px] items-center justify-between pl-1">
          <div className="flex items-center gap-2.5">
            <span
              className="flex size-10 items-center justify-center rounded-full bg-lilac text-base font-extrabold"
              aria-hidden="true"
            >
              {firstName[0]?.toUpperCase()}
            </span>
            <span className="text-[17px] font-extrabold">Hi, {firstName}</span>
          </div>
          <Link
            href="/soon?screen=notifications&from=me"
            prefetch={false}
            aria-label="Notifications"
            className="flex size-11 items-center justify-center rounded-full bg-card"
          >
            <Icon name="bell" size={20} />
          </Link>
        </header>

        {stored.status === "found" ? (
          <ScoreSection report={stored.report} reportHref="/report">
            <NextMoves tips={saved?.tips ?? []} tipsHref="/tips" />
          </ScoreSection>
        ) : (
          <>
            <NoFileSection startHref="/soon?screen=build&from=me" checkedAt={stored.checkedAt} />
            <NextMoves tips={saved?.tips ?? []} tipsHref="/tips" />
          </>
        )}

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
