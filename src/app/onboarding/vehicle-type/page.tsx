"use client";

import { CarFront, Motorbike } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  ChoiceCard,
  OnboardingStep,
} from "@/components/onboarding/OnboardingStep";
import { useSession } from "@/providers/SessionProvider";
import type { VehicleType } from "@/types/ride";

export default function VehicleTypeOnboardingPage() {
  const { draft, updateDraft } = useSession();
  const router = useRouter();

  function choose(vehicleType: VehicleType) {
    updateDraft({ ...draft, vehicleType });
    router.push("/onboarding/personal");
  }

  return (
    <OnboardingStep
      step={2}
      total={4}
      flow="Driver setup"
      title="What will you drive?"
      description="Passengers see your vehicle type on every package you publish."
      back={{ href: "/onboarding/role", label: "Change role" }}
    >
      <div className="grid gap-3">
        <ChoiceCard
          icon={<Motorbike />}
          title="Motorcycle"
          description="Quick trips around the city, usually one passenger seat."
          selected={draft.vehicleType === "bike"}
          onClick={() => choose("bike")}
        />
        <ChoiceCard
          icon={<CarFront />}
          title="Car"
          description="Comfortable commutes with room for more passengers."
          selected={draft.vehicleType === "car"}
          onClick={() => choose("car")}
        />
      </div>
    </OnboardingStep>
  );
}
