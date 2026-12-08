import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const tones = {
  error: {
    icon: XCircle,
    className: "border-danger/25 bg-danger/[0.07] text-danger",
    role: "alert" as const,
  },
  warning: {
    icon: AlertTriangle,
    className: "border-warning/25 bg-warning/[0.07] text-warning",
    role: "status" as const,
  },
  success: {
    icon: CheckCircle2,
    className: "border-success/25 bg-success/[0.07] text-success",
    role: "status" as const,
  },
  info: {
    icon: Info,
    className: "border-info/25 bg-info/[0.07] text-info",
    role: "status" as const,
  },
};

export function Alert({
  tone = "info",
  title,
  children,
  action,
  className,
}: {
  tone?: keyof typeof tones;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const { icon: Icon, className: toneClass, role } = tones[tone];
  return (
    <div
      role={role}
      className={cn(
        "flex items-start gap-3 rounded-lg border px-3.5 py-3 text-[13px] leading-relaxed",
        toneClass,
        className,
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-medium">{title}</p>}
        {children && (
          <div className={cn(title ? "mt-0.5 text-fg-muted" : "text-current")}>
            {children}
          </div>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
