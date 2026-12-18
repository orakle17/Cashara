import Link from "next/link";
import { Icon } from "@/components/Icon";

export function BackLink({ href, label = "Back" }: { href: string; label?: string }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="-ml-2 flex size-11 items-center justify-center rounded-full"
    >
      <Icon name="back" size={22} />
    </Link>
  );
}
