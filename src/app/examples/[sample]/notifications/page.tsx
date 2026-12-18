import type { Metadata } from "next";
import { say } from "@/i18n";
import { getMessages } from "@/server/i18n";
import { notFound } from "next/navigation";
import { NotificationsView } from "@/components/NotificationsView";
import { findSampleUser } from "@/server/sample-users";

type Props = { params: Promise<{ sample: string }> };

export async function generateMetadata(): Promise<Metadata> {
  const m = await getMessages();
  return { title: say(m.examples.exampleSuffix, { title: m.notifications.metaTitle }) };
}

/** Example notifications, to show what people are told. Nothing here is real. */
export default async function ExampleNotificationsPage({ params }: Props) {
  const user = findSampleUser((await params).sample);
  if (!user) notFound();
  const base = `/examples/${user.slug}`;
  const m = (await getMessages()).notifications;
  const at = (days: number) => new Date(Date.UTC(2026, 11, 1 - days, 9)).toISOString();
  return (
    <NotificationsView
      back={base}
      items={[
        {
          id: "1",
          type: "report_change",
          title: m.changed,
          body: say(m.plusOne, { first: say(m.upMany, { n: 18 }) }),
          href: `${base}/report`,
          unread: true,
          at: at(0),
        },
        {
          id: "2",
          type: "dispute_update",
          title: m.exampleUpdate,
          body: m.exampleUpdateBody,
          href: `${base}/report?tab=disputes`,
          unread: false,
          at: at(3),
        },
        {
          id: "3",
          type: "reminder",
          title: m.exampleTips,
          body: m.exampleTipsBody,
          href: `${base}/tips`,
          unread: false,
          at: at(30),
        },
      ]}
      note={
        <p className="px-1 text-[13px] leading-relaxed text-muted">
          {say(m.exampleNote, { name: user.firstName })}
        </p>
      }
    />
  );
}
