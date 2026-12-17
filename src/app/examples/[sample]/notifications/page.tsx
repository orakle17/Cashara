import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NotificationsView } from "@/components/NotificationsView";
import { findSampleUser } from "@/server/sample-users";

type Props = { params: Promise<{ sample: string }> };

export const metadata: Metadata = { title: "Notifications (example)" };

/** Example notifications, to show what people are told. Nothing here is real. */
export default async function ExampleNotificationsPage({ params }: Props) {
  const user = findSampleUser((await params).sample);
  if (!user) notFound();
  const base = `/examples/${user.slug}`;
  const at = (days: number) => new Date(Date.UTC(2026, 11, 1 - days, 9)).toISOString();
  return (
    <NotificationsView
      back={base}
      items={[
        {
          id: "1",
          type: "report_change",
          title: "Your report changed",
          body: "Your score went up 18 points. Plus 1 more change.",
          href: `${base}/report`,
          unread: true,
          at: at(0),
        },
        {
          id: "2",
          type: "dispute_update",
          title: "Your dispute has an update",
          body: "Open Report, then Disputes, to see it.",
          href: `${base}/report?tab=disputes`,
          unread: false,
          at: at(3),
        },
        {
          id: "3",
          type: "reminder",
          title: "You have 2 tips still to do",
          body: "Each one you finish can make your record stronger.",
          href: `${base}/tips`,
          unread: false,
          at: at(30),
        },
      ]}
      note={
        <p className="px-1 text-[13px] leading-relaxed text-muted">
          Example: these show what {user.firstName} would be told. None of it is real.
        </p>
      }
    />
  );
}
