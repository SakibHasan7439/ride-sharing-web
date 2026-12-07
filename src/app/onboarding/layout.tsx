'use client';

import { ProtectedRoute } from '@/components/auth/ProtectedRoute';

export default function OnboardingLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <ProtectedRoute onboarding><main className="onboarding-page">{children}</main></ProtectedRoute>;
}
