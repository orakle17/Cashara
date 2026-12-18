import Link from "next/link";
import { ROLE_LABEL, type Staff } from "@/server/admin/staff";
import { staffSignOut } from "./actions";

export function AdminHeader({
  staff,
  back,
}: {
  staff: Staff;
  back?: { href: string; label: string };
}) {
  return (
    <header className="flex flex-col gap-3 bg-lilac px-5 pt-4 pb-5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-extrabold tracking-wide text-violet-text uppercase">
          Cashara team
        </span>
        <form action={staffSignOut}>
          <button
            type="submit"
            className="flex min-h-11 items-center rounded-full bg-card px-4 text-sm font-extrabold"
          >
            Sign out
          </button>
        </form>
      </div>
      <p className="text-sm text-[#3a2a8c]">
        {staff.displayName} · {ROLE_LABEL[staff.role]}
        {staff.role === "reviewer" ? " (can look, can't change)" : ""}
      </p>
      <nav aria-label="Team screens" className="flex flex-wrap gap-2">
        {[
          ["/admin/disputes", "Disputes"],
          ["/admin/pilot", "Pilot reports"],
          ["/admin/offers", "Offers"],
          ["/admin/guides", "Guides"],
          ["/admin/switches", "Switches"],
          ["/admin/launch", "Launch"],
        ].map(([href, label]) => (
          <Link
            key={href}
            href={href as string}
            className="flex min-h-11 items-center rounded-full bg-card px-4 text-sm font-extrabold"
          >
            {label}
          </Link>
        ))}
      </nav>
      {back && (
        <Link href={back.href} className="flex min-h-11 items-center text-sm font-extrabold">
          ← {back.label}
        </Link>
      )}
    </header>
  );
}
