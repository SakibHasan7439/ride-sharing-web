"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Check } from "lucide-react";
import { OnboardingStep } from "@/components/onboarding/OnboardingStep";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Input, fieldAria } from "@/components/ui/field";
import { useAuth } from "@/providers/AuthProvider";
import { useSession } from "@/providers/SessionProvider";

const schema = z.object({
  makeModel: z
    .string()
    .trim()
    .min(2, "Enter the make and model.")
    .max(80, "Keep it under 80 characters."),
  color: z
    .string()
    .trim()
    .min(2, "Enter the vehicle color.")
    .max(40, "Keep it under 40 characters."),
  plate: z
    .string()
    .trim()
    .min(3, "Enter the plate number.")
    .max(30, "Keep it under 30 characters."),
});
type Values = z.infer<typeof schema>;

export default function VehicleOnboardingPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { draft, completeOnboarding } = useSession();
  const [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      makeModel: draft.vehicle?.makeModel || "",
      color: draft.vehicle?.color || "",
      plate: draft.vehicle?.plate || "",
    },
  });

  async function submit(values: Values) {
    setError("");
    if (!user)
      return setError("Your session expired. Log in again to continue.");
    if (
      !draft.fullName ||
      !draft.phone ||
      !draft.role ||
      !draft.vehicleType ||
      !draft.licenseNumber
    )
      return setError(
        "Some earlier steps are incomplete. Go back and fill in your details first.",
      );
    try {
      await completeOnboarding({
        uid: user.uid,
        role: "driver",
        fullName: draft.fullName,
        phone: draft.phone,
        email: user.email || "",
        licenseNumber: draft.licenseNumber,
        vehicleType: draft.vehicleType,
        vehicle: values,
      });
      router.replace("/app");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not save your profile.",
      );
    }
  }

  return (
    <OnboardingStep
      step={4}
      total={4}
      flow="Driver setup"
      title="Tell us about your vehicle"
      description="These details help passengers recognize your ride at pickup."
      back={{ href: "/onboarding/personal", label: "Your details" }}
    >
      {error && (
        <Alert tone="error" className="mb-5">
          {error}
        </Alert>
      )}
      <form className="grid gap-4" onSubmit={handleSubmit(submit)} noValidate>
        <Field
          label="Make and model"
          htmlFor="makeModel"
          error={errors.makeModel?.message}
        >
          <Input
            {...fieldAria("makeModel", errors.makeModel?.message)}
            placeholder={
              draft.vehicleType === "bike"
                ? "e.g. Honda CB Hornet"
                : "e.g. Toyota Axio"
            }
            {...register("makeModel")}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Color" htmlFor="color" error={errors.color?.message}>
            <Input
              {...fieldAria("color", errors.color?.message)}
              placeholder="e.g. Silver"
              {...register("color")}
            />
          </Field>
          <Field
            label="Plate number"
            htmlFor="plate"
            error={errors.plate?.message}
          >
            <Input
              {...fieldAria("plate", errors.plate?.message)}
              autoCapitalize="characters"
              placeholder="e.g. Dhaka Metro-Ga 12-3456"
              {...register("plate")}
            />
          </Field>
        </div>
        <Button
          type="submit"
          variant="primary"
          size="lg"
          block
          loading={isSubmitting}
          className="mt-2"
        >
          {isSubmitting ? (
            "Finishing…"
          ) : (
            <>
              Complete setup <Check />
            </>
          )}
        </Button>
      </form>
    </OnboardingStep>
  );
}
