"use client";

import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

type ToastTone = "success" | "error" | "info";
type ToastItem = {
  id: number;
  tone: ToastTone;
  title: string;
  description?: string;
};
type ToastInput = Omit<ToastItem, "id" | "tone"> & { tone?: ToastTone };

const ToastContext = createContext<((toast: ToastInput) => void) | null>(null);

const icons = { success: CheckCircle2, error: XCircle, info: Info };
const iconTone = {
  success: "text-success",
  error: "text-danger",
  info: "text-info",
};

/** Lightweight, dependency-free toasts announced through a polite live region. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback(
    (id: number) =>
      setItems((current) => current.filter((item) => item.id !== id)),
    [],
  );
  const push = useCallback(
    (input: ToastInput) => {
      const id = ++nextId.current;
      setItems((current) => [
        ...current.slice(-2),
        { tone: "success", ...input, id },
      ]);
      window.setTimeout(
        () => dismiss(id),
        input.tone === "error" ? 7000 : 4500,
      );
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div
        aria-live="polite"
        aria-relevant="additions"
        className="pointer-events-none fixed inset-x-3 bottom-3 z-[100] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:items-end"
      >
        {items.map((item) => {
          const Icon = icons[item.tone];
          return (
            <div
              key={item.id}
              role={item.tone === "error" ? "alert" : "status"}
              className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-line-strong bg-surface-2 px-4 py-3 shadow-popover animate-in fade-in slide-in-from-bottom-2 duration-200"
            >
              <Icon
                className={cn("mt-0.5 size-4 shrink-0", iconTone[item.tone])}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-fg">{item.title}</p>
                {item.description && (
                  <p className="mt-0.5 text-[13px] text-fg-muted">
                    {item.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                className="-mr-1 grid size-6 place-items-center rounded-md text-fg-subtle hover:bg-surface-3 hover:text-fg"
                aria-label="Dismiss notification"
              >
                <X className="size-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const push = useContext(ToastContext);
  if (!push) throw new Error("useToast must be used within ToastProvider.");
  return push;
}
