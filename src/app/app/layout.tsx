'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { AppShell } from '@/components/app/AppShell';
import { useAuth } from '@/providers/AuthProvider';
import { useSession } from '@/providers/SessionProvider';
import { getOnboardingPath } from '@/lib/authRouting';

export default function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { user, isReady } = useAuth();
  const { isSessionReady, isOnboardingComplete, draft } = useSession();
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    if (isReady && !user) router.replace('/login');
    else if (isReady && user && isSessionReady && !isOnboardingComplete) router.replace(getOnboardingPath(draft));
  }, [isReady, user, isSessionReady, isOnboardingComplete, draft, router]);
  if (!isReady || (user && !isSessionReady) || !user || !isOnboardingComplete) return <main className="page-center">{isReady ? 'Preparing your account…' : 'Checking your session…'}</main>;
  return <AppShell key={path.startsWith('/app/chat/') ? 'chat' : 'app'}>{children}</AppShell>;
}
