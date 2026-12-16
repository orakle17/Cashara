import { ExampleBadge } from "@/components/ExampleBadge";
import { formatTime } from "@/lib/format";
import { latestExampleText } from "@/server/example-inbox";

/** Test builds don't send real texts, so show the latest one here, clearly marked. */
export async function ExampleInbox({ phone }: { phone: string }) {
  const data = await latestExampleText(phone);
  return (
    <section
      aria-label="Example inbox"
      className="flex flex-col gap-2 rounded-[18px] border-2 border-dashed border-violet bg-violet-light p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-extrabold">Example inbox</span>
        <ExampleBadge>Test build</ExampleBadge>
      </div>
      {data ? (
        <>
          <p className="text-[15px] leading-snug">{data.body}</p>
          <span className="text-xs font-semibold text-muted-strong">
            Received {formatTime(data.created_at)}
          </span>
        </>
      ) : (
        <p className="text-sm leading-snug text-muted-strong">
          No text yet. It can take a few seconds: refresh this page.
        </p>
      )}
      <p className="text-xs leading-snug text-muted-strong">
        No real text is sent while Cashara uses the SMS mock. Real users will get it on their phone.
      </p>
    </section>
  );
}
