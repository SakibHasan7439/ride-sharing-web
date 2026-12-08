import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={cn("size-7 shrink-0", className)}
    >
      <rect width="64" height="64" rx="16" fill="#2dd4bf" />
      <path
        d="M38 16v22a10 10 0 0 1-17.3 6.8"
        fill="none"
        stroke="#042420"
        strokeWidth="7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Logo({
  href = "/",
  className,
}: {
  href?: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2.5 rounded-md text-[15px] font-semibold tracking-tight text-fg",
        className,
      )}
    >
      <LogoMark />
      Jatriya
    </Link>
  );
}
