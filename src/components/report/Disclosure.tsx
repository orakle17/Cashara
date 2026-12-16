import { Icon } from "@/components/Icon";

/**
 * A row that opens in place to explain itself. Uses the browser's own <details>, which is
 * keyboard- and screen-reader-friendly and needs no JavaScript on slow phones.
 */
export function Disclosure({
  id,
  open,
  summary,
  children,
  last,
}: {
  id: string;
  open?: boolean;
  summary: React.ReactNode;
  children: React.ReactNode;
  last?: boolean;
}) {
  return (
    <details
      id={id}
      open={open}
      className={`group scroll-mt-24 ${last ? "" : "border-b border-divider"}`}
    >
      <summary className="flex min-h-[68px] cursor-pointer list-none items-center gap-3 py-3.5 [&::-webkit-details-marker]:hidden">
        <span className="flex grow flex-col gap-2">{summary}</span>
        <Icon
          name="chevron"
          size={18}
          strokeWidth={2.4}
          className="shrink-0 transition-transform group-open:rotate-90"
        />
      </summary>
      <div className="flex flex-col gap-2.5 pb-4 pl-[52px]">{children}</div>
    </details>
  );
}
