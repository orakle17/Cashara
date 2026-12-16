import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TabBar, type TabId } from "@/components/TabBar";
import { TipsView } from "@/components/tips/TipsView";
import { scoreFactors } from "@/domain/tips/factors";
import { GOALS } from "@/domain/tips/goals";
import { findSampleUser, loadSampleReport } from "@/server/sample-users";
import { exampleTips } from "@/server/tips";

type Props = { params: Promise<{ sample: string }>; searchParams: Promise<{ stage?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const user = findSampleUser((await params).sample);
  return { title: user ? `Tips · ${user.firstName} (example)` : "Tips" };
}

export default async function ExampleTipsPage({ params, searchParams }: Props) {
  const user = findSampleUser((await params).sample);
  if (!user) notFound();
  const [result, { stage }] = await Promise.all([loadSampleReport(user), searchParams]);
  const report = result.status === "found" ? result.report : null;
  const base = `/examples/${user.slug}`;
  const hrefFor = (t: TabId) =>
    t === "home"
      ? base
      : t === "report" || t === "tips"
        ? `${base}/${t}`
        : `/soon?screen=${t}&from=${user.slug}`;

  return (
    <>
      <TipsView
        score={report?.score ?? null}
        stage={stage}
        base={`${base}/tips`}
        tips={exampleTips(report, user.goal)}
        factors={scoreFactors(report)}
        goal={user.goal ? GOALS[user.goal] : null}
        goalHref={null}
        hrefs={{ report: `${base}/report`, build: `/soon?screen=build&from=${user.slug}` }}
        live={false}
        note={
          <p className="text-[13px] leading-relaxed text-muted">
            Example data. {user.firstName} isn&apos;t a real person, and what each goal needs is an
            example until lenders share their real rules.
          </p>
        }
      />
      <TabBar active="tips" hrefFor={hrefFor} />
    </>
  );
}
