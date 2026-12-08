"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type TabOption<T extends string> = {
  value: T;
  label: ReactNode;
  count?: number;
};

/**
 * Segmented tab list (ARIA tabs pattern with arrow-key navigation). Pair each
 * tab with a panel via `idPrefix`: tabs are `${idPrefix}-tab-${value}` and the
 * panel should use id `${idPrefix}-panel` and aria-labelledby the active tab.
 */
export function Tabs<T extends string>({
  value,
  onChange,
  options,
  label,
  idPrefix,
  className,
}: {
  value: T;
  onChange: (value: T) => void;
  options: TabOption<T>[];
  label: string;
  idPrefix: string;
  className?: string;
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const delta =
      event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    const next = (index + delta + options.length) % options.length;
    refs.current[next]?.focus();
    onChange(options[next].value);
  }

  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        "inline-flex rounded-lg border border-line bg-surface p-0.5",
        className,
      )}
    >
      {options.map((option, index) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            ref={(node) => {
              refs.current[index] = node;
            }}
            id={`${idPrefix}-tab-${option.value}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={`${idPrefix}-panel`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              "inline-flex h-8 items-center gap-2 rounded-md px-3 text-[13px] font-medium transition-colors",
              selected
                ? "bg-surface-3 text-fg shadow-sm"
                : "text-fg-muted hover:text-fg",
            )}
          >
            {option.label}
            {option.count != null && (
              <span
                className={cn(
                  "tabular text-xs",
                  selected ? "text-fg-muted" : "text-fg-subtle",
                )}
              >
                {option.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
