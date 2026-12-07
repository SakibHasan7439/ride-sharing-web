'use client';

import { useRouter } from 'next/navigation';
import { useSession } from '@/providers/SessionProvider';
import type { VehicleType } from '@/types/ride';

export default function VehicleTypeOnboardingPage() {
  const { draft, updateDraft } = useSession();
  const router = useRouter();
  function choose(vehicleType: VehicleType) { updateDraft({ ...draft, vehicleType }); router.push('/onboarding/personal'); }
  return <section className="onboarding-card"><p className="eyebrow">Step 2 of 3 · Driver</p><h1>Choose your ride type</h1><p className="auth-description">Pick the vehicle you’ll use for your Jatriya rides.</p><div className="role-grid"><button className="role-tile" onClick={() => choose('bike')}><span className="role-icon">◉</span><strong>Motorcycle</strong><small>Quick rides around the city</small></button><button className="role-tile" onClick={() => choose('car')}><span className="role-icon">▰</span><strong>Car</strong><small>Comfortable rides with more seats</small></button></div><button className="text-button" onClick={() => router.push('/onboarding/role')}>Back to role</button></section>;
}
