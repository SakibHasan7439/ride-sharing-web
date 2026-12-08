"use client";

import Link from "next/link";
import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { FullPageLoader } from "@/components/ui/full-page-loader";
import { getOnboardingPath } from "@/lib/authRouting";
import { useAuth } from "@/providers/AuthProvider";
import { useSession } from "@/providers/SessionProvider";

/**
 * Client-side navigation guard. It improves routing only: authorization is
 * enforced by the Firebase Realtime Database rules.
 *  - signed out → /login
 *  - onboarding incomplete → the next onboarding step
 *  - onboarding complete but on an onboarding route → /app
 */
export function ProtectedRoute({
  children,
  onboarding = false,
}: {
  children: ReactNode;
  onboarding?: boolean;
}) {
  const { user, isReady, error } = useAuth();
  const { isSessionReady, isOnboardingComplete, draft } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (isReady && !user) router.replace("/login");
    else if (
      isReady &&
      user &&
      isSessionReady &&
      onboarding &&
      isOnboardingComplete
    )
      router.replace("/app");
    else if (
      isReady &&
      user &&
      isSessionReady &&
      !onboarding &&
      !isOnboardingComplete
    )
      router.replace(getOnboardingPath(draft));
  }, [
    isReady,
    user,
    isSessionReady,
    onboarding,
    isOnboardingComplete,
    draft,
    router,
  ]);

  if (!isReady || (user && !isSessionReady))
    return <FullPageLoader label="Checking your session…" />;
  if (error && !user) {
    return (
      <main className="grid min-h-dvh place-items-center px-6">
        <div className="w-full max-w-sm">
          <Alert tone="error" title="We couldn’t restore your session">
            {error}
          </Alert>
          <Link
            href="/login"
            className={buttonVariants({
              variant: "primary",
              block: true,
              className: "mt-4",
            })}
          >
            Continue to log in
          </Link>
        </div>
      </main>
    );
  }
  if (
    !user ||
    (onboarding && isOnboardingComplete) ||
    (!onboarding && !isOnboardingComplete)
  )
    return <FullPageLoader label="Taking you to the right page…" />;
  return children;
}
