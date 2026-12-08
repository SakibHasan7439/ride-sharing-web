"use client";

import { CarFront, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  ChoiceCard,
  OnboardingStep,
} from "@/components/onboarding/OnboardingStep";
import { useSession } from "@/providers/SessionProvider";
import type { UserRole } from "@/types/ride";

export default function RoleOnboardingPage() {
  const { draft, updateDraft } = useSession();
  const router = useRouter();

  function choose(role: UserRole) {
    updateDraft({ ...draft, role });
    router.push(
      role === "driver" ? "/onboarding/vehicle-type" : "/onboarding/personal",
    );
  }

  return (
    <OnboardingStep
      step={1}
      total={draft.role === "driver" ? 4 : 2}
      flow="Account type"
      title="How will you use Jatriya?"
      description="Choose the role that fits your trips. You can finish your profile in the next step."
    >
      <div className="grid gap-3">
        <ChoiceCard
          icon={<UserRound />}
          title="Passenger"
          description="Request rides and join weekly packages on your route."
          selected={draft.role === "passenger"}
          onClick={() => choose("passenger")}
        />
        <ChoiceCard
          icon={<CarFront />}
          title="Driver"
          description="Offer seats on trips you already drive and manage requests."
          selected={draft.role === "driver"}
          onClick={() => choose("driver")}
        />
      </div>
    </OnboardingStep>
  );
}
