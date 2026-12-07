'use client';

import { useEffect, useState } from 'react';
import { subscribeOnboardingDraft, type OnboardingDraft } from '@/services/users';

export function useOnboardingDraft(uid: string | undefined) {
  const [draft, setDraft] = useState<OnboardingDraft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(uid));

  useEffect(() => {
    if (!uid) return;
    const unsubscribe = subscribeOnboardingDraft(
      uid,
      (nextDraft) => { setDraft(nextDraft); setIsLoading(false); },
      (message) => { setError(message); setIsLoading(false); },
    );
    return unsubscribe;
  }, [uid]);

  return { draft: uid ? draft : null, error: uid ? error : null, isLoading: uid ? isLoading : false };
}
