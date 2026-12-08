import { Check } from "lucide-react";
import { passwordChecks } from "@/lib/validation";
import { cn } from "@/lib/utils";

export function PasswordChecklist({
  value,
  id,
}: {
  value: string;
  id?: string;
}) {
  return (
    <ul
      id={id}
      className="flex flex-wrap gap-x-4 gap-y-1 text-xs"
      aria-label="Password requirements"
    >
      {passwordChecks.map((check) => {
        const met = check.test(value);
        return (
          <li
            key={check.label}
            className={cn(
              "flex items-center gap-1.5 transition-colors",
              met ? "text-success" : "text-fg-subtle",
            )}
          >
            <Check
              className={cn("size-3", !met && "opacity-40")}
              aria-hidden="true"
            />
            {check.label}
            <span className="sr-only">{met ? "(met)" : "(not met)"}</span>
          </li>
        );
      })}
    </ul>
  );
}
