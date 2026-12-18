import type { Metadata } from "next";
import { cantSwitchOn, FEATURE_INFO } from "@/domain/features/switches";
import { formatDate, formatTime } from "@/lib/format";
import { getConfig } from "@/server/adapters";
import { requireStaff } from "@/server/admin/staff";
import { FEATURES } from "@/server/config";
import { createAdminClient } from "@/server/supabase/admin";
import { AdminHeader } from "../AdminHeader";
import { setFeature } from "./actions";
import { SwitchForm } from "./SwitchForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Switches" };

const when = (at: string) => `${formatDate(at)}, ${formatTime(at)}`;

export default async function SwitchesPage() {
  const staff = await requireStaff();
  const admin = createAdminClient();
  const [switches, changes, members, ticked] = await Promise.all([
    admin.from("feature_switches").select("key, enabled, note, updated_by, updated_at"),
    admin
      .from("feature_switch_changes")
      .select("id, key, enabled, note, changed_by, created_at")
      .order("created_at", { ascending: false })
      .limit(20),
    admin.from("staff_members").select("id, display_name"),
    admin.from("launch_confirmations").select("key"),
  ]);
  const confirmed = new Set((ticked.data ?? []).map((t) => t.key));
  const config = getConfig();
  const names = new Map((members.data ?? []).map((m) => [m.id, m.display_name]));
  const byKey = new Map((switches.data ?? []).map((s) => [s.key, s]));
  const isAdmin = staff.role === "administrator";
  const failed = Boolean(switches.error);

  return (
    <>
      <AdminHeader staff={staff} />
      <main className="flex flex-col gap-4 px-5 pt-5 pb-10">
        <h1 className="text-[28px] leading-[1.1] font-extrabold tracking-[-0.8px]">Switches</h1>
        <p className="text-sm leading-relaxed text-muted">
          Turn partner features on when a partner signs, or off to pause them. Changes show to
          everyone straight away. Only administrators can switch, and each change needs a reason.
          {config.environment === "live"
            ? " On the live app, a feature can't go on while it still uses example data."
            : " This is a test build: features can use example data here."}
        </p>
        {failed && (
          <p role="alert" className="rounded-[18px] bg-peach px-4 py-3 text-sm font-semibold">
            The switches couldn&apos;t load, so every partner feature counts as off. Try again in a
            minute.
          </p>
        )}

        {FEATURES.map((f) => {
          const info = FEATURE_INFO[f];
          const row = byKey.get(f);
          const on = Boolean(row?.enabled);
          const blocked = cantSwitchOn(f, config, confirmed);
          const provider = info.service ? config.providers[info.service] : null;
          return (
            <section
              key={f}
              aria-labelledby={`sw-${f}`}
              className="flex flex-col gap-2 rounded-3xl bg-card p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <h2 id={`sw-${f}`} className="text-[17px] font-extrabold">
                  {info.label}
                </h2>
                <span
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-extrabold ${on ? "bg-mint-light text-brand-text" : "bg-page text-muted-strong"}`}
                >
                  <span
                    aria-hidden="true"
                    className={`size-2 rounded-full ${on ? "bg-status-good" : "bg-track"}`}
                  />
                  {on ? "On" : info.built ? "Off" : "Not built yet"}
                </span>
              </div>
              <p className="text-sm leading-relaxed">{info.what}</p>
              <p className="text-[13px] leading-relaxed text-muted">
                <strong className="text-muted-strong">When off:</strong> {info.whenOff}
              </p>
              <p className="text-[13px] text-muted">
                Uses the {info.service} service:{" "}
                {provider === "mock" ? "mock (example data)" : provider}.
              </p>
              {row?.note && row.updated_by && (
                <p className="text-[13px] text-muted">
                  Last changed by {names.get(row.updated_by) ?? "a team member"} on{" "}
                  {when(row.updated_at)}: &ldquo;{row.note}&rdquo;
                </p>
              )}
              {isAdmin &&
                !failed &&
                (on ? (
                  <SwitchForm
                    id={`reason-${f}`}
                    on={false}
                    action={setFeature.bind(null, f, false)}
                  />
                ) : blocked ? (
                  <p className="text-[13px] font-semibold text-muted-strong">{blocked}</p>
                ) : (
                  <SwitchForm id={`reason-${f}`} on action={setFeature.bind(null, f, true)} />
                ))}
            </section>
          );
        })}

        <section aria-labelledby="history" className="flex flex-col gap-2 rounded-3xl bg-card p-4">
          <h2 id="history" className="text-[17px] font-extrabold">
            Recent changes
          </h2>
          {(changes.data ?? []).length === 0 ? (
            <p className="text-sm text-muted">No changes yet.</p>
          ) : (
            <ul className="flex flex-col">
              {(changes.data ?? []).map((c, i, all) => (
                <li
                  key={c.id}
                  className={`py-2.5 text-sm ${i < all.length - 1 ? "border-b border-divider" : ""}`}
                >
                  <span className="font-extrabold">
                    {FEATURE_INFO[c.key as keyof typeof FEATURE_INFO]?.label ?? c.key} switched{" "}
                    {c.enabled ? "on" : "off"}
                  </span>
                  <span className="block text-[13px] text-muted">
                    {when(c.created_at)} by{" "}
                    {c.changed_by ? (names.get(c.changed_by) ?? "a team member") : "a team member"}:
                    &ldquo;{c.note}&rdquo;
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
