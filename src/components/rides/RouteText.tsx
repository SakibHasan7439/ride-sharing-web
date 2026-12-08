import { cn } from "@/lib/utils";

/** Compact "origin → destination" label with route-endpoint markers. */
export function RouteText({
  from,
  to,
  className,
  size = "md",
}: {
  from: string;
  to: string;
  className?: string;
  size?: "md" | "lg";
}) {
  return (
    <span
      className={cn(
        "flex min-w-0 items-center gap-2 font-medium text-fg",
        size === "lg" ? "text-base" : "text-sm",
        className,
      )}
    >
      <span
        className="size-2 shrink-0 rounded-full border-2 border-accent"
        aria-hidden="true"
      />
      <span className="truncate">{from}</span>
      <span className="shrink-0 text-fg-subtle" aria-label="to">
        →
      </span>
      <span
        className="size-2 shrink-0 rounded-full bg-[#a78bfa]"
        aria-hidden="true"
      />
      <span className="truncate">{to}</span>
    </span>
  );
}

/** Vertical from/to block for detail views. */
export function RouteStack({
  from,
  fromDetail,
  to,
  toDetail,
}: {
  from: string;
  fromDetail?: string;
  to: string;
  toDetail?: string;
}) {
  return (
    <ol className="relative grid gap-4 pl-6 before:absolute before:top-2 before:bottom-2 before:left-[5px] before:w-px before:bg-line-strong">
      <li className="relative">
        <span
          className="absolute top-1.5 -left-6 size-[11px] rounded-full border-2 border-accent bg-surface"
          aria-hidden="true"
        />
        <p className="text-xs text-fg-subtle">From</p>
        <p className="text-sm font-medium text-fg">{from}</p>
        {fromDetail && fromDetail !== from && (
          <p className="mt-0.5 text-xs text-fg-muted">{fromDetail}</p>
        )}
      </li>
      <li className="relative">
        <span
          className="absolute top-1.5 -left-6 size-[11px] rounded-full bg-[#a78bfa]"
          aria-hidden="true"
        />
        <p className="text-xs text-fg-subtle">To</p>
        <p className="text-sm font-medium text-fg">{to}</p>
        {toDetail && toDetail !== to && (
          <p className="mt-0.5 text-xs text-fg-muted">{toDetail}</p>
        )}
      </li>
    </ol>
  );
}
