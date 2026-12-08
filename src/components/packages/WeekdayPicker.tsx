"use client";

import { WEEKDAY_OPTIONS } from "@/lib/packages/labels";
import { cn } from "@/lib/utils";
import type { Weekday } from "@/types/ride";

const WEEKDAYS: Weekday[] = ["mon", "tue", "wed", "thu", "fri"];

export function WeekdayPicker({
  value,
  onChange,
  labelledBy,
  invalid,
}: {
  value: Weekday[];
  onChange: (days: Weekday[]) => void;
  labelledBy?: string;
  invalid?: boolean;
}) {
  const order = WEEKDAY_OPTIONS.map((day) => day.id);
  const set = (days: Weekday[]) =>
    onChange([...days].sort((a, b) => order.indexOf(a) - order.indexOf(b)));
  const toggle = (day: Weekday) =>
    set(
      value.includes(day)
        ? value.filter((item) => item !== day)
        : [...value, day],
    );

  return (
    <div className="grid gap-2">
      <div
        role="group"
        aria-labelledby={labelledBy}
        className="grid grid-cols-7 gap-1.5"
      >
        {WEEKDAY_OPTIONS.map((day) => {
          const selected = value.includes(day.id);
          return (
            <button
              key={day.id}
              type="button"
              aria-pressed={selected}
              aria-label={day.label}
              onClick={() => toggle(day.id)}
              className={cn(
                "h-10 rounded-lg border text-[13px] font-medium transition-colors",
                selected
                  ? "border-accent/60 bg-accent/12 text-accent"
                  : cn(
                      "bg-surface-3 text-fg-muted hover:border-fg-subtle/50 hover:text-fg",
                      invalid ? "border-danger/60" : "border-line-strong",
                    ),
              )}
            >
              <span aria-hidden="true">{day.short}</span>
            </button>
          );
        })}
      </div>
      <div className="flex gap-3 text-xs">
        <button
          type="button"
          className="text-fg-muted hover:text-accent"
          onClick={() => set(WEEKDAYS)}
        >
          Mon–Fri
        </button>
        <button
          type="button"
          className="text-fg-muted hover:text-accent"
          onClick={() => set(["sun", "mon", "tue", "wed", "thu"])}
        >
          Sun–Thu
        </button>
        <button
          type="button"
          className="text-fg-muted hover:text-accent"
          onClick={() => set(order)}
        >
          Every day
        </button>
        {value.length > 0 && (
          <button
            type="button"
            className="ml-auto text-fg-subtle hover:text-fg"
            onClick={() => onChange([])}
          >
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
