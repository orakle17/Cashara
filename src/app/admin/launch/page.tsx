import type { Metadata } from "next";
import type { LaunchGroup } from "@/domain/launch/checks";
import { formatDate } from "@/lib/format";
import { getConfig } from "@/server/adapters";
import { requireStaff } from "@/server/admin/staff";
import { loadLaunchStatus } from "@/server/launch";
import { AdminHeader } from "../AdminHeader";
import { setLaunchItem } from "./actions";
import { TickForm, UntickForm } from "./ItemForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Launch readiness" };

const GROUPS: Array<{ group: LaunchGroup; title: string }> = [
  { group: "Settings", title: "Settings (checked automatically)" },
  { group: "Lawyer", title: "From the lawyer" },
  { group: "CRC", title: "From CRC" },
  { group: "Founders", title: "For the founders" },
  { group: "Security", title: "Security" },
];

export default async function LaunchPage() {
  const staff = await requireStaff();
  const { checks, open, confirmations } = await loadLaunchStatus();
  const isAdmin = staff.role === "administrator";
  const left = checks.filter((c) => !c.ok).length;
  const live = getConfig().environment === "live";

  return (
    <>
      <AdminHeader staff={staff} />
      <main className="flex flex-col gap-4 px-5 pt-5 pb-10">
        <h1 className="text-[28px] leading-[1.1] font-extrabold tracking-[-0.8px]">
          Launch readiness
        </h1>
        <section
          className={`flex flex-col gap-1 rounded-3xl p-4 ${left === 0 ? "bg-mint" : "bg-lemon"}`}
        >
          <p className="text-[17px] font-extrabold">
            {left === 0 ? "Everything is ready" : `${left} of ${checks.length} still to do`}
          </p>
          <p className="text-sm leading-relaxed">
            {live
              ? open
                ? "This is the live app, and it's open to real people."
                : "This is the live app. It stays closed to sign-ups until everything here is ticked."
              : "This is a test build, so it's open for testing whatever this list says. The live app uses this same list to decide when to open."}
          </p>
        </section>
        {GROUPS.map(({ group, title }) => {
          const items = checks.filter((c) => c.group === group);
          return (
            <section key={group} className="flex flex-col rounded-3xl bg-card px-4 py-2">
              <h2 className="pt-1 pb-1 text-[17px] font-extrabold">{title}</h2>
              <ul className="flex flex-col">
                {items.map((c, i) => {
                  const confirmation = confirmations.get(c.key);
                  return (
                    <li
                      key={c.key}
                      className={`flex flex-col gap-1 py-3 ${i < items.length - 1 ? "border-b border-divider" : ""}`}
                    >
                      <span className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className={`mt-1.5 size-2.5 shrink-0 rounded-full ${c.ok ? "bg-status-good" : "bg-status-action"}`}
                        />
                        <span className="flex flex-col">
                          <span className="text-sm font-semibold">
                            <span className="sr-only">{c.ok ? "Done: " : "To do: "}</span>
                            {c.label}
                          </span>
                          {c.detail && (
                            <span className="text-[13px] text-[#a13b00]">{c.detail}</span>
                          )}
                          {confirmation && (
                            <span className="text-xs text-muted">
                              Ticked by {confirmation.by}, {formatDate(confirmation.confirmedAt)}:{" "}
                              {confirmation.note}
                            </span>
                          )}
                        </span>
                      </span>
                      {c.manual && isAdmin && (
                        <span className="pl-5">
                          {c.ok ? (
                            <UntickForm action={setLaunchItem.bind(null, c.key, false)} />
                          ) : (
                            <TickForm action={setLaunchItem.bind(null, c.key, true)} />
                          )}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
        {!isAdmin && <p className="text-xs text-muted">Only administrators can tick items off.</p>}
      </main>
    </>
  );
}
