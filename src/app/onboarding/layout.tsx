import type { Metadata } from "next";
import { OnboardingFrame } from "@/components/onboarding/OnboardingFrame";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";

export const metadata: Metadata = {
  title: "Set up your account",
  robots: { index: false, follow: false },
};

export default function OnboardingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <ProtectedRoute onboarding>
      <OnboardingFrame>{children}</OnboardingFrame>
    </ProtectedRoute>
  );
}
