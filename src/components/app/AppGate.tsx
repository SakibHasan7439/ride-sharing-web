"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/app/AppShell";
import { FullPageLoader } from "@/components/ui/full-page-loader";
import { getOnboardingPath } from "@/lib/authRouting";
import { useAuth } from "@/providers/AuthProvider";
import { useSession } from "@/providers/SessionProvider";

/** Waits for Firebase auth + profile, then routes signed-out or incomplete users away. */
export function AppGate({ children }: { children: ReactNode }) {
  const { user, isReady } = useAuth();
  const { isSessionReady, isOnboardingComplete, draft } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (isReady && !user) router.replace("/login");
    else if (isReady && user && isSessionReady && !isOnboardingComplete)
      router.replace(getOnboardingPath(draft));
  }, [isReady, user, isSessionReady, isOnboardingComplete, draft, router]);

  if (!isReady || !user || !isSessionReady || !isOnboardingComplete)
    return (
      <FullPageLoader
        label={isReady ? "Preparing your account…" : "Checking your session…"}
      />
    );
  return <AppShell>{children}</AppShell>;
}
