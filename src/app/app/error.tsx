"use client";

import { useEffect } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AppError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-md py-20 text-center" role="alert">
      <h1 className="text-xl font-semibold">
        Something went wrong on this page
      </h1>
      <p className="mt-2 text-sm text-fg-muted">
        Your rides and messages are safe. Try loading the page again; if it
        keeps happening, check your connection.
      </p>
      <Button variant="primary" className="mt-6" onClick={() => retry()}>
        <RotateCcw /> Try again
      </Button>
    </div>
  );
}
