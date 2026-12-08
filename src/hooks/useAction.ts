"use client";

import { useCallback, useState } from "react";
import { useToast } from "@/components/ui/toast";

/**
 * Runs one mutation at a time, tracks which control is busy, and reports the
 * outcome as a toast. Returns true when the action succeeded.
 */
export function useAction() {
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  const run = useCallback(
    async (
      key: string,
      action: () => unknown,
      messages: {
        success?: string;
        successDetail?: string;
        error?: string;
      } = {},
    ) => {
      setBusy(key);
      try {
        await action();
        if (messages.success)
          toast({
            tone: "success",
            title: messages.success,
            description: messages.successDetail,
          });
        return true;
      } catch (cause) {
        toast({
          tone: "error",
          title: messages.error ?? "That didn’t work",
          description:
            cause instanceof Error ? cause.message : "Please try again.",
        });
        return false;
      } finally {
        setBusy(null);
      }
    },
    [toast],
  );

  return { busy, run };
}
