'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/providers/AuthProvider';
import { useSession } from '@/providers/SessionProvider';
import { getOnboardingPath } from '@/lib/authRouting';

export function ProtectedRoute({ children, onboarding = false }: { children: ReactNode; onboarding?: boolean }) {
  const { user, isReady, error } = useAuth();
  const { isSessionReady, isOnboardingComplete, draft } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (isReady && !user) router.replace('/login');
    else if (isReady && user && isSessionReady && onboarding && isOnboardingComplete) router.replace('/app');
    else if (isReady && user && isSessionReady && !onboarding && !isOnboardingComplete) router.replace(getOnboardingPath(draft));
  }, [isReady, user, isSessionReady, onboarding, isOnboardingComplete, draft, router]);

  if (!isReady || (user && !isSessionReady)) return <main className="page-center" aria-live="polite">Checking your session…</main>;
  if (error && !user) {
    return <main className="page-center"><section className="auth-card"><p className="error-text">{error}</p><a className="button-link" href="/login">Continue to sign in</a></section></main>;
  }
  if (!user || (onboarding && isOnboardingComplete) || (!onboarding && !isOnboardingComplete)) return <main className="page-center" aria-live="polite">Taking you to the right page…</main>;
  return children;
}
