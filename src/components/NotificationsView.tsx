import Link from "next/link";
import { Icon } from "@/components/Icon";
import { formatDate, formatTime } from "@/lib/format";
import type { NotificationView } from "@/server/notifications";

/** The list behind the bell. Each one opens where it points; unread ones have a dot. */
export function NotificationsView({
  items,
  back,
  open,
  markAll,
  remindersOn,
  toggleReminders,
  note,
}: {
  items: NotificationView[];
  back: string;
  /** Opens one (marks it read). Left out on the examples, where items are plain links. */
  open?: (id: string) => () => Promise<void>;
  markAll?: () => Promise<void>;
  remindersOn?: boolean;
  toggleReminders?: () => Promise<void>;
  note?: React.ReactNode;
}) {
  const unread = items.filter((n) => n.unread).length;
  return (
    <main className="flex flex-col gap-4 px-5 pt-3 pb-12">
      <Link
        href={back}
        aria-label="Back"
        className="-ml-2 flex size-11 items-center justify-center rounded-full"
      >
        <Icon name="back" size={22} />
      </Link>
      <div className="flex items-end justify-between gap-3">
        <h1 className="text-[32px] leading-[1.1] font-extrabold tracking-[-1px]">Notifications</h1>
        {markAll && unread > 0 && (
          <form action={markAll}>
            <button
              type="submit"
              className="flex min-h-11 items-center text-sm font-extrabold text-brand-text"
            >
              Mark all as read
            </button>
          </form>
        )}
      </div>
      {items.length === 0 ? (
        <p className="rounded-3xl bg-card p-5 text-sm leading-relaxed text-muted">
          Nothing yet. We&apos;ll tell you here when your report changes, a dispute moves on or a
          lender replies.
        </p>
      ) : (
        <ul className="flex flex-col rounded-3xl bg-card px-4">
          {items.map((n, i) => {
            const body = (
              <span className="flex w-full items-start gap-3 py-3.5 text-left">
                <span
                  aria-hidden="true"
                  className={`mt-1.5 size-2.5 shrink-0 rounded-full ${n.unread ? "bg-violet" : "bg-transparent"}`}
                />
                <span className="flex grow flex-col gap-0.5">
                  <span className={`text-[15px] ${n.unread ? "font-extrabold" : "font-semibold"}`}>
                    <span className="sr-only">{n.unread ? "New: " : ""}</span>
                    {n.title}
                  </span>
                  <span className="text-[13px] leading-snug text-muted">{n.body}</span>
                  <span className="text-xs text-muted">
                    {formatDate(n.at)}, {formatTime(n.at)}
                  </span>
                </span>
                <Icon name="chevron" size={18} strokeWidth={2.4} className="mt-1 shrink-0" />
              </span>
            );
            return (
              <li key={n.id} className={i < items.length - 1 ? "border-b border-divider" : ""}>
                {open ? (
                  <form action={open(n.id)}>
                    <button type="submit" className="w-full">
                      {body}
                    </button>
                  </form>
                ) : (
                  <Link href={n.href} prefetch={false}>
                    {body}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {toggleReminders && (
        <section className="flex flex-col gap-1.5 rounded-3xl bg-card p-4">
          <h2 className="text-[17px] font-extrabold">Monthly reminders</h2>
          <p className="text-sm leading-relaxed text-muted">
            {remindersOn
              ? "Once a month, we remind you about tips still to do. Never about borrowing."
              : "Off. You'll still hear about your report, disputes and lenders' replies."}
          </p>
          <form action={toggleReminders}>
            <button
              type="submit"
              className="flex min-h-11 items-center text-sm font-extrabold text-brand-text"
            >
              {remindersOn ? "Turn off reminders" : "Turn on reminders"}
            </button>
          </form>
        </section>
      )}
      {note}
    </main>
  );
}
