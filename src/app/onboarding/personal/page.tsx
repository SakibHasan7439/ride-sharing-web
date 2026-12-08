"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight } from "lucide-react";
import { OnboardingStep } from "@/components/onboarding/OnboardingStep";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Input, fieldAria } from "@/components/ui/field";
import { fullNameField, phoneField } from "@/lib/validation";
import { useAuth } from "@/providers/AuthProvider";
import { useSession } from "@/providers/SessionProvider";

const baseSchema = z.object({
  fullName: fullNameField,
  phone: phoneField,
  licenseNumber: z.string().trim(),
});
const driverSchema = baseSchema.extend({
  licenseNumber: z
    .string()
    .trim()
    .min(5, "Enter a valid driving license number (5 to 40 characters).")
    .max(40, "Enter a valid driving license number (5 to 40 characters)."),
});
type Values = z.infer<typeof baseSchema>;

export default function PersonalOnboardingPage() {
  const { user } = useAuth();
  const { draft, updateDraft, completeOnboarding } = useSession();
  const router = useRouter();
  const driver = draft.role === "driver";
  const [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(driver ? driverSchema : baseSchema),
    defaultValues: {
      fullName: draft.fullName || user?.displayName || "",
      phone: draft.phone || "",
      licenseNumber: draft.licenseNumber || "",
    },
  });

  async function submit(values: Values) {
    setError("");
    const next = {
      ...draft,
      fullName: values.fullName,
      phone: values.phone,
      licenseNumber: driver ? values.licenseNumber : undefined,
    };
    updateDraft(next);
    if (driver) {
      router.push("/onboarding/vehicle");
      return;
    }
    if (!user)
      return setError("Your session expired. Log in again to continue.");
    try {
      await completeOnboarding({
        uid: user.uid,
        role: "passenger",
        fullName: values.fullName,
        phone: values.phone,
        email: user.email || "",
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
      step={driver ? 3 : 2}
      total={driver ? 4 : 2}
      flow={driver ? "Driver setup" : "Passenger setup"}
      title="Your contact details"
      description={
        driver
          ? "Passengers you confirm can see your name and phone number. Your license number is used for your driver profile."
          : "Drivers you confirm a ride with can see your name and phone number."
      }
      back={
        driver
          ? { href: "/onboarding/vehicle-type", label: "Vehicle type" }
          : { href: "/onboarding/role", label: "Change role" }
      }
    >
      {error && (
        <Alert tone="error" className="mb-5">
          {error}
        </Alert>
      )}
      <form className="grid gap-4" onSubmit={handleSubmit(submit)} noValidate>
        <Field
          label="Full name"
          htmlFor="fullName"
          error={errors.fullName?.message}
        >
          <Input
            {...fieldAria("fullName", errors.fullName?.message)}
            autoComplete="name"
            {...register("fullName")}
          />
        </Field>
        <Field
          label="Phone number"
          htmlFor="phone"
          error={errors.phone?.message}
          hint="Include the country code, e.g. +8801712345678."
        >
          <Input
            {...fieldAria("phone", errors.phone?.message, true)}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+8801…"
            {...register("phone")}
          />
        </Field>
        {driver && (
          <Field
            label="Driving license number"
            htmlFor="licenseNumber"
            error={errors.licenseNumber?.message}
          >
            <Input
              {...fieldAria("licenseNumber", errors.licenseNumber?.message)}
              autoComplete="off"
              {...register("licenseNumber")}
            />
          </Field>
        )}
        <Button
          type="submit"
          variant="primary"
          size="lg"
          block
          loading={isSubmitting}
          className="mt-2"
        >
          {driver ? (
            <>
              Continue <ArrowRight />
            </>
          ) : isSubmitting ? (
            "Finishing…"
          ) : (
            <>
              Finish setup <ArrowRight />
            </>
          )}
        </Button>
      </form>
    </OnboardingStep>
  );
}
