import Link from "next/link";
import { getMessages } from "@/server/i18n";
import { Icon, type IconName } from "./Icon";

export type TabId = "home" | "report" | "tips" | "build" | "offers";

const TABS: Array<{ id: TabId; icon: IconName }> = [
  { id: "home", icon: "home" },
  { id: "report", icon: "report" },
  { id: "tips", icon: "tips" },
  { id: "build", icon: "build" },
  { id: "offers", icon: "offers" },
];

/** Floating white tab bar: every tab has an icon and a name; the current one has a green pill. */
export async function TabBar({
  active,
  hrefFor,
}: {
  active: TabId;
  hrefFor: (tab: TabId) => string;
}) {
  const m = (await getMessages()).tabs;
  return (
    <nav
      aria-label={m.main}
      className="fixed inset-x-0 bottom-0 z-10 mx-auto w-full max-w-[480px] px-3 pb-[max(14px,env(safe-area-inset-bottom))]"
    >
      <ul className="flex h-[70px] items-center justify-between rounded-[35px] bg-card px-1.5 shadow-[0_8px_24px_rgba(14,15,19,0.14)]">
        {TABS.map((tab) => {
          const isActive = tab.id === active;
          return (
            <li key={tab.id}>
              <Link
                href={hrefFor(tab.id)}
                prefetch={false}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-h-[58px] w-16 flex-col items-center justify-center gap-[3px] text-[11px] ${
                  isActive ? "font-extrabold text-ink" : "font-semibold text-muted-strong"
                }`}
              >
                <span
                  className={`flex h-[30px] w-12 items-center justify-center rounded-[15px] ${isActive ? "bg-brand" : ""}`}
                >
                  <Icon name={tab.icon} size={20} />
                </span>
                {m[tab.id]}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
