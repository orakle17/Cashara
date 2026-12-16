import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Team admin", template: "%s · Cashara team" },
  robots: { index: false, follow: false },
};

/** Cashara team screens. Every page checks two-step sign-in and the person's role. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-dvh flex-col">{children}</div>;
}
