import { getMessages } from "@/server/i18n";
import { BackLink } from "./BackLink";

/** The frame for a calculator page: sky header with a white card overlapping it. */
export async function CalcPage({
  title,
  intro,
  back,
  children,
}: {
  title: string;
  intro: string;
  back: string;
  children: React.ReactNode;
}) {
  const all = await getMessages();
  return (
    <main className="pb-12">
      <section className="bg-sky px-5 pt-3 pb-16">
        <BackLink href={back} label={all.common.back} />
        <h1 className="mt-2 text-[32px] leading-[1.1] font-extrabold tracking-[-1px]">{title}</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-[#21405f]">{intro}</p>
      </section>
      <div className="relative mx-4 -mt-11 rounded-[28px] bg-card p-4">{children}</div>
      <p className="mx-5 mt-3 text-[13px] leading-relaxed text-muted">{all.guides.staysOnPhone}</p>
    </main>
  );
}

/** Only go back to a Cashara screen ("/…"), never to another site. */
export function safeBack(from: string | undefined): string {
  return from && /^\/[a-z0-9/_-]*$/i.test(from) && !from.startsWith("//") ? from : "/guides";
}
