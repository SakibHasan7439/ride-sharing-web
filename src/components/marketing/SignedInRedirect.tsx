"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";

/** Preserves the original behavior of `/`: signed-in users continue to the app. */
export function SignedInRedirect() {
  const { user, isReady } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (isReady && user) router.replace("/app");
  }, [isReady, user, router]);
  return null;
}
