import Link from "next/link";
import { Icon, type IconName } from "./Icon";

export type TabId = "home" | "report" | "tips" | "build" | "offers";

const TABS: Array<{ id: TabId; label: string; icon: IconName }> = [
  { id: "home", label: "Home", icon: "home" },
  { id: "report", label: "Report", icon: "report" },
  { id: "tips", label: "Tips", icon: "tips" },
  { id: "build", label: "Build", icon: "build" },
  { id: "offers", label: "Offers", icon: "offers" },
];

/** Floating white tab bar: every tab has an icon and a name; the current one has a green pill. */
export function TabBar({ active, hrefFor }: { active: TabId; hrefFor: (tab: TabId) => string }) {
  return (
    <nav
      aria-label="Main"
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
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
