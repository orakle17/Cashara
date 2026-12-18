import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { getMessages } from "@/server/i18n";
import { requireUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";
import { loadActiveGoal } from "@/server/tips";
import { GoalForm } from "./GoalForm";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).goalPicker.metaTitle };
}

export default async function GoalPage() {
  const user = await requireUser();
  const current = await loadActiveGoal(await createUserClient(), user.id);
  const all = await getMessages();
  const m = all.goalPicker;
  return (
    <main className="flex flex-col gap-4 px-5 pt-3 pb-10">
      <Link
        href="/tips"
        aria-label={all.common.back}
        className="-ml-2 flex size-11 items-center justify-center rounded-full"
      >
        <Icon name="back" size={22} />
      </Link>
      <h1 className="text-[32px] leading-[1.1] font-extrabold tracking-[-1px]">{m.title}</h1>
      <p className="text-base leading-relaxed text-muted">{m.intro}</p>
      <GoalForm current={current} m={m} names={all.goals} />
    </main>
  );
}
