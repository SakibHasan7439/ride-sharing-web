import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Step container with a visual progress track and accessible step text. */
export function OnboardingStep({
  step,
  total,
  flow,
  title,
  description,
  back,
  children,
}: {
  step: number;
  total: number;
  flow: string;
  title: string;
  description: string;
  back?: { href: string; label: string };
  children: ReactNode;
}) {
  return (
    <section className="w-full max-w-lg animate-in fade-in slide-in-from-bottom-1 duration-300">
      <div className="flex items-center justify-between gap-4">
        <p className="text-xs font-medium text-fg-muted">
          Step {step} of {total}{" "}
          <span className="text-fg-subtle">· {flow}</span>
        </p>
        {back && (
          <Link
            href={back.href}
            className="inline-flex items-center gap-1 text-xs text-fg-muted hover:text-fg"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" /> {back.label}
          </Link>
        )}
      </div>
      <div
        className="mt-3 grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
        aria-hidden="true"
      >
        {Array.from({ length: total }, (_, index) => (
          <span
            key={index}
            className={cn(
              "h-1 rounded-full transition-colors duration-300",
              index < step ? "bg-accent" : "bg-line-strong",
            )}
          />
        ))}
      </div>
      <h1 className="mt-8 text-2xl font-semibold tracking-tight sm:text-[28px]">
        {title}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-fg-muted">
        {description}
      </p>
      <div className="mt-8">{children}</div>
    </section>
  );
}

/** Large selectable option used for role and vehicle type choices. */
export function ChoiceCard({
  icon,
  title,
  description,
  selected,
  onClick,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  selected?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "group flex w-full items-center gap-4 rounded-xl border bg-surface p-4 text-left transition-[border-color,background-color] duration-150 hover:border-accent/50 hover:bg-surface-2 sm:p-5",
        selected ? "border-accent/60 bg-accent/[0.06]" : "border-line-strong",
      )}
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-lg border border-line-strong bg-surface-2 text-accent [&_svg]:size-5">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-fg">{title}</span>
        <span className="mt-0.5 block text-[13px] text-fg-muted">
          {description}
        </span>
      </span>
      <span
        className={cn(
          "size-4 shrink-0 rounded-full border-2 transition-colors",
          selected
            ? "border-accent bg-accent shadow-[inset_0_0_0_3px_var(--color-surface)]"
            : "border-line-strong group-hover:border-fg-subtle",
        )}
        aria-hidden="true"
      />
    </button>
  );
}
