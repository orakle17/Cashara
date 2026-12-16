import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { requireUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";
import { loadActiveGoal } from "@/server/tips";
import { GoalForm } from "./GoalForm";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Your goal" };

export default async function GoalPage() {
  const user = await requireUser();
  const current = await loadActiveGoal(await createUserClient(), user.id);
  return (
    <main className="flex flex-col gap-4 px-5 pt-3 pb-10">
      <Link
        href="/tips"
        aria-label="Back"
        className="-ml-2 flex size-11 items-center justify-center rounded-full"
      >
        <Icon name="back" size={22} />
      </Link>
      <h1 className="text-[32px] leading-[1.1] font-extrabold tracking-[-1px]">
        What are you working towards?
      </h1>
      <p className="text-base leading-relaxed text-muted">
        Pick one goal. Your tips will show what it usually needs. You can change it any time.
      </p>
      <GoalForm current={current} />
    </main>
  );
}
