"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Car, ExternalLink, Motorbike, Star } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input, Textarea, fieldAria } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { useToast } from "@/components/ui/toast";
import { fullNameField, phoneField } from "@/lib/validation";
import { useSession } from "@/providers/SessionProvider";
import { updateUserProfile } from "@/services/users";
import type { UserProfile } from "@/types/ride";

const detailsSchema = z.object({
  fullName: fullNameField,
  phone: phoneField,
  bio: z.string().trim().max(300, "Keep it under 300 characters."),
});
type Details = z.infer<typeof detailsSchema>;

const vehicleSchema = z.object({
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
type Vehicle = z.infer<typeof vehicleSchema>;

function DetailsForm({ profile }: { profile: UserProfile }) {
  const toast = useToast();
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<Details>({
    resolver: zodResolver(detailsSchema),
    defaultValues: {
      fullName: profile.fullName,
      phone: profile.phone,
      bio: profile.bio ?? "",
    },
  });
  const bio = useWatch({ control, name: "bio" }) ?? "";

  async function save(values: Details) {
    try {
      await updateUserProfile(profile.uid, {
        fullName: values.fullName,
        phone: values.phone,
        bio: values.bio || undefined,
      });
      reset(values);
      toast({ title: "Profile saved" });
    } catch (cause) {
      toast({
        tone: "error",
        title: "Could not save your profile",
        description: cause instanceof Error ? cause.message : undefined,
      });
    }
  }

  return (
    <Card>
      <CardHeader
        title="Personal details"
        description="Your name and phone are shared with people you confirm a ride with."
      />
      <form onSubmit={handleSubmit(save)} noValidate className="grid gap-4 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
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
          <Field label="Phone" htmlFor="phone" error={errors.phone?.message}>
            <Input
              {...fieldAria("phone", errors.phone?.message)}
              type="tel"
              autoComplete="tel"
              {...register("phone")}
            />
          </Field>
        </div>
        <Field
          label="Email"
          htmlFor="email"
          hint="Your sign-in email can’t be changed here."
        >
          <Input
            {...fieldAria("email", undefined, true)}
            value={profile.email}
            readOnly
            disabled
          />
        </Field>
        <Field
          label="About you"
          htmlFor="bio"
          optional
          error={errors.bio?.message}
          labelAside={
            <span className="text-xs text-fg-subtle tabular">
              {bio.length}/300
            </span>
          }
        >
          <Textarea
            {...fieldAria("bio", errors.bio?.message)}
            maxLength={300}
            placeholder="A line or two about your commute, e.g. office hours or where you usually wait."
            {...register("bio")}
          />
        </Field>
        <div className="flex justify-end gap-2">
          {isDirty && (
            <Button variant="ghost" onClick={() => reset()}>
              Discard
            </Button>
          )}
          <Button
            type="submit"
            variant="primary"
            disabled={!isDirty}
            loading={isSubmitting}
          >
            Save changes
          </Button>
        </div>
      </form>
    </Card>
  );
}

function VehicleForm({ profile }: { profile: UserProfile }) {
  const toast = useToast();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<Vehicle>({
    resolver: zodResolver(vehicleSchema),
    defaultValues: {
      makeModel: profile.vehicle?.makeModel ?? "",
      color: profile.vehicle?.color ?? "",
      plate: profile.vehicle?.plate ?? "",
    },
  });

  async function save(values: Vehicle) {
    try {
      await updateUserProfile(profile.uid, { vehicle: values });
      reset(values);
      toast({
        title: "Vehicle updated",
        description: "Passengers will see the new details.",
      });
    } catch (cause) {
      toast({
        tone: "error",
        title: "Could not update your vehicle",
        description: cause instanceof Error ? cause.message : undefined,
      });
    }
  }

  return (
    <Card>
      <CardHeader
        icon={profile.vehicleType === "bike" ? <Motorbike /> : <Car />}
        title="Vehicle"
        description={`${profile.vehicleType === "bike" ? "Motorcycle" : "Car"} · shown on your packages so passengers can recognize you.`}
      />
      <form onSubmit={handleSubmit(save)} noValidate className="grid gap-4 p-5">
        <Field
          label="Make and model"
          htmlFor="makeModel"
          error={errors.makeModel?.message}
        >
          <Input
            {...fieldAria("makeModel", errors.makeModel?.message)}
            {...register("makeModel")}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Color" htmlFor="color" error={errors.color?.message}>
            <Input
              {...fieldAria("color", errors.color?.message)}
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
              {...register("plate")}
            />
          </Field>
        </div>
        {profile.licenseNumber && (
          <p className="text-xs text-fg-subtle">
            License on file ending in {profile.licenseNumber.slice(-4)}
          </p>
        )}
        <div className="flex justify-end gap-2">
          {isDirty && (
            <Button variant="ghost" onClick={() => reset()}>
              Discard
            </Button>
          )}
          <Button
            type="submit"
            variant="primary"
            disabled={!isDirty}
            loading={isSubmitting}
          >
            Save vehicle
          </Button>
        </div>
      </form>
    </Card>
  );
}

export default function ProfilePage() {
  const { profile, requests, seatRequests, myPackages } = useSession();

  const activity = useMemo(() => {
    if (!profile) return [];
    const isDriver = profile.role === "driver";
    const rides = requests.filter(
      (request) =>
        request.status === "confirmed" &&
        (isDriver
          ? request.driverId === profile.uid
          : request.passengerId === profile.uid),
    ).length;
    const seats = seatRequests.filter(
      (seat) =>
        seat.status === "confirmed" &&
        (isDriver
          ? seat.riderId === profile.uid
          : seat.passengerId === profile.uid),
    ).length;
    return isDriver
      ? [
          { label: "Packages published", value: myPackages.length },
          { label: "Confirmed passengers", value: seats },
          { label: "Confirmed rides", value: rides },
        ]
      : [
          { label: "Confirmed rides", value: rides },
          { label: "Package seats", value: seats },
        ];
  }, [profile, requests, seatRequests, myPackages]);

  if (!profile) return null;

  return (
    <>
      <PageHeader
        title="Profile"
        description="Manage the details other riders see."
        actions={
          <Link
            href={`/app/profile/${profile.uid}`}
            className={buttonVariants({ size: "sm" })}
          >
            <ExternalLink /> View public profile
          </Link>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Card className="self-start">
          <div className="flex flex-col items-center px-5 pt-8 pb-6 text-center">
            <Avatar name={profile.fullName} size="xl" />
            <h2 className="mt-4 text-lg font-semibold">{profile.fullName}</h2>
            <div className="mt-2 flex flex-wrap justify-center gap-1.5">
              <Badge tone="accent" className="capitalize">
                {profile.role}
              </Badge>
              {profile.rating != null ? (
                <Badge>
                  <Star className="fill-warning text-warning" />{" "}
                  {profile.rating.toFixed(1)}
                </Badge>
              ) : (
                <Badge>No ratings yet</Badge>
              )}
            </div>
            {profile.memberSince && (
              <p className="mt-3 text-xs text-fg-subtle">
                Member since {profile.memberSince}
              </p>
            )}
          </div>
          <dl className="grid divide-y divide-line border-t border-line">
            {activity.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between px-5 py-3 text-[13px]"
              >
                <dt className="text-fg-muted">{item.label}</dt>
                <dd className="font-medium tabular">{item.value}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <div className="grid content-start gap-6">
          <DetailsForm profile={profile} />
          {profile.role === "driver" && <VehicleForm profile={profile} />}
        </div>
      </div>
    </>
  );
}
