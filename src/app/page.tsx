'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/providers/AuthProvider';

export default function HomePage() {
  const { user, isReady } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (isReady) router.replace(user ? '/app' : '/login');
  }, [isReady, user, router]);
  return <main className="page-center" aria-live="polite">Loading your account…</main>;
}
