'use client';

import { useRouter } from 'next/navigation';
import { useSession } from '@/providers/SessionProvider';
import type { UserRole } from '@/types/ride';

export default function RoleOnboardingPage() {
  const { draft, updateDraft } = useSession();
  const router = useRouter();
  function choose(role: UserRole) {
    updateDraft({ ...draft, role });
    router.push(role === 'driver' ? '/onboarding/vehicle-type' : '/onboarding/personal');
  }
  return <section className="onboarding-card"><p className="eyebrow">Step 1 of 3</p><h1>How will you use Jatriya?</h1><p className="auth-description">Choose the role that fits your trips. You can complete your profile next.</p><div className="role-grid"><button className="role-tile" onClick={() => choose('passenger')}><span className="role-icon">↗</span><strong>Passenger</strong><small>Find a ride that fits your routine</small></button><button className="role-tile" onClick={() => choose('driver')}><span className="role-icon">⌁</span><strong>Driver</strong><small>Offer rides and manage your trips</small></button></div></section>;
}
