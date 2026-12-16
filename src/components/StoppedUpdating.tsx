import Link from "next/link";

/** Shown once the person withdrew consent to get their report: it's no longer refreshed. */
export function StoppedUpdating() {
  return (
    <section className="flex flex-col gap-1.5 rounded-[22px] bg-lemon p-4">
      <p className="text-[15px] font-extrabold">We&apos;ve stopped updating this report</p>
      <p className="text-[13px] leading-relaxed">
        You withdrew consent to get your report from CRC, so this is your last one.{" "}
        <Link href="/settings/consents" prefetch={false} className="font-extrabold underline">
          Turn it back on
        </Link>
      </p>
    </section>
  );
}
