import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col gap-4 px-5 pt-16 pb-10">
      <h1 className="text-[32px] leading-[1.1] font-extrabold tracking-[-1px]">
        We can&apos;t find that page
      </h1>
      <p className="text-base leading-relaxed text-muted">
        The link may be old or mistyped. Go back to the start and try again.
      </p>
      <Link
        href="/"
        className="mt-2 flex min-h-12 items-center justify-center rounded-full bg-brand text-[15px] font-extrabold text-ink"
      >
        Go to the start
      </Link>
    </main>
  );
}
