import { ExampleBadge } from "@/components/ExampleBadge";
import { formatTime } from "@/lib/format";
import { say } from "@/i18n";
import { latestExampleText } from "@/server/example-inbox";
import { getMessages } from "@/server/i18n";

/** Test builds don't send real texts, so show the latest one here, clearly marked. */
export async function ExampleInbox({ phone }: { phone: string }) {
  const [data, all] = await Promise.all([latestExampleText(phone), getMessages()]);
  const m = all.shared;
  return (
    <section
      aria-label={m.exampleInbox}
      className="flex flex-col gap-2 rounded-[18px] border-2 border-dashed border-violet bg-violet-light p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-extrabold">{m.exampleInbox}</span>
        <ExampleBadge>{m.testBuild}</ExampleBadge>
      </div>
      {data ? (
        <>
          <p className="text-[15px] leading-snug">{data.body}</p>
          <span className="text-xs font-semibold text-muted-strong">
            {say(m.received, { time: formatTime(data.created_at) })}
          </span>
        </>
      ) : (
        <p className="text-sm leading-snug text-muted-strong">{m.noTextYet}</p>
      )}
      <p className="text-xs leading-snug text-muted-strong">{m.noRealText}</p>
    </section>
  );
}
