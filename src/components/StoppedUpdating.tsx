import Link from "next/link";
import { getMessages } from "@/server/i18n";

/** Shown once the person withdrew consent to get their report: it's no longer refreshed. */
export async function StoppedUpdating() {
  const m = (await getMessages()).shared;
  return (
    <section className="flex flex-col gap-1.5 rounded-[22px] bg-lemon p-4">
      <p className="text-[15px] font-extrabold">{m.stoppedTitle}</p>
      <p className="text-[13px] leading-relaxed">
        {m.stoppedBody}{" "}
        <Link href="/settings/consents" prefetch={false} className="font-extrabold underline">
          {m.turnBackOn}
        </Link>
      </p>
    </section>
  );
}
