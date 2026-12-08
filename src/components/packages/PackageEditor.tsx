"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Save } from "lucide-react";
import { RouteMap } from "@/components/map/RouteMap";
import { WeekdayPicker } from "@/components/packages/WeekdayPicker";
import { PlaceSearch } from "@/components/places/PlaceSearch";
import { RouteText } from "@/components/rides/RouteText";
import { Alert } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input, Select, fieldAria } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { useToast } from "@/components/ui/toast";
import { WEEKDAY_COMMUTE } from "@/constants/ride";
import { formatDate } from "@/lib/format";
import {
  formatClockDisplay,
  formatPricePerWeek,
  formatWeekdays,
  packageEndsAt,
  packageLengthLabel,
} from "@/lib/packages/labels";
import { cn } from "@/lib/utils";
import { useSession } from "@/providers/SessionProvider";
import type { Place } from "@/types/geo";
import type { RidePackage, TripType, Weekday } from "@/types/ride";

const schema = z.object({
  tripType: z.enum(["going", "coming", "round_trip"]),
  goingTime: z.string(),
  comingTime: z.string(),
  packageLength: z.enum(["weekly", "days_15", "monthly"]),
  price: z.coerce
    .number({ error: "Enter a weekly price." })
    .finite()
    .positive("Enter a weekly price greater than 0."),
  seats: z.coerce
    .number({ error: "Enter the number of seats." })
    .int("Use a whole number of seats.")
    .min(1, "Offer at least 1 seat.")
    .max(6, "You can offer up to 6 seats."),
  startOffset: z.enum(["0", "1", "7"]),
});
type FormInput = z.input<typeof schema>;
type FormValues = z.output<typeof schema>;

const tripTypes: Array<{ value: TripType; label: string; hint: string }> = [
  { value: "going", label: "Going", hint: "One way, outbound" },
  { value: "coming", label: "Coming", hint: "One way, return" },
  { value: "round_trip", label: "Round trip", hint: "Both directions" },
];

function startOfLocalDay(offset: number) {
  const day = new Date();
  day.setHours(0, 0, 0, 0);
  day.setDate(day.getDate() + offset);
  return day.getTime();
}

export function PackageEditor({ initial }: { initial?: RidePackage }) {
  const router = useRouter();
  const toast = useToast();
  const { createPackage, updatePackage } = useSession();
  const [from, setFrom] = useState<Place | null>(initial?.from ?? null);
  const [to, setTo] = useState<Place | null>(initial?.to ?? null);
  const [weekdays, setWeekdays] = useState<Weekday[]>(
    initial?.weekdays ?? WEEKDAY_COMMUTE,
  );
  const [placeErrors, setPlaceErrors] = useState<{
    from?: string;
    to?: string;
    days?: string;
  }>({});
  const [error, setError] = useState("");
  const bookedSeats = initial ? initial.seats - initial.seatsLeft : 0;

  const {
    register,
    handleSubmit,
    control,
    setError: setFieldError,
    formState: { errors, isSubmitting },
  } = useForm<FormInput, unknown, FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      tripType: initial?.tripType ?? "round_trip",
      goingTime: initial?.goingTime ?? "08:30",
      comingTime: initial?.comingTime ?? "18:00",
      packageLength: initial?.packageLength ?? "monthly",
      price: initial?.pricePerWeek ?? 5000,
      seats: initial?.seats ?? 3,
      startOffset: "0",
    },
  });
  const [
    tripType,
    goingTime,
    comingTime,
    packageLength,
    price,
    seats,
    startOffset,
  ] = useWatch({
    control,
    name: [
      "tripType",
      "goingTime",
      "comingTime",
      "packageLength",
      "price",
      "seats",
      "startOffset",
    ],
  });
  const needsGoing = tripType === "going" || tripType === "round_trip";
  const needsComing = tripType === "coming" || tripType === "round_trip";
  const [startPreview] = useState(() => ({
    "0": startOfLocalDay(0),
    "1": startOfLocalDay(1),
    "7": startOfLocalDay(7),
  }));
  const startsAt = initial?.startsAt ?? startPreview[startOffset ?? "0"];
  const endsAt = packageEndsAt(startsAt, packageLength ?? "monthly");
  const places = [from, to].filter((place): place is Place => Boolean(place));
  const priceNumber = Number(price);

  async function submit(values: FormValues) {
    setError("");
    const next: typeof placeErrors = {};
    if (!from) next.from = "Choose where the route starts.";
    if (!to) next.to = "Choose where the route ends.";
    if (from && to && from.id === to.id)
      next.to = "Start and end need to be different places.";
    if (!weekdays.length) next.days = "Pick at least one day.";
    setPlaceErrors(next);
    // These fields live outside react-hook-form, so move focus to the first one that needs attention.
    if (next.from || next.to)
      document
        .getElementById(next.from ? "package-from" : "package-to")
        ?.focus();
    else if (next.days)
      document
        .getElementById("package-days")
        ?.scrollIntoView({ block: "center" });
    if (values.seats < bookedSeats) {
      setFieldError("seats", {
        message: `${bookedSeats} ${bookedSeats === 1 ? "seat is" : "seats are"} already booked. Offer at least that many.`,
      });
      return;
    }
    if (Object.keys(next).length || !from || !to) return;
    const payload = {
      from,
      to,
      tripType: values.tripType,
      goingTime: needsGoing ? values.goingTime : undefined,
      comingTime: needsComing ? values.comingTime : undefined,
      weekdays,
      packageLength: values.packageLength,
      pricePerWeek: Math.round(values.price),
      seats: values.seats,
      startsAt:
        initial?.startsAt ?? startOfLocalDay(Number(values.startOffset)),
    };
    try {
      if (initial) await updatePackage(initial.id, payload);
      else await createPackage(payload);
      toast({
        tone: "success",
        title: initial ? "Package updated" : "Package published",
        description: initial
          ? undefined
          : "Passengers with matching commutes can now ask to join.",
      });
      router.replace(initial ? `/app/packages/${initial.id}` : "/app/packages");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not save your package.",
      );
    }
  }

  return (
    <>
      <PageHeader
        back={{
          href: initial ? `/app/packages/${initial.id}` : "/app/packages",
          label: initial ? "Package" : "Packages",
        }}
        title={initial ? "Edit package" : "Create a package"}
        description="Share a route you drive regularly, your schedule and a weekly price."
      />
      <form
        onSubmit={handleSubmit(submit)}
        noValidate
        className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]"
      >
        <div className="grid content-start gap-6">
          <Card>
            <CardHeader
              title="Route"
              description="Passengers are matched by how close their pickup and drop-off are to this route."
            />
            <div className="grid gap-4 p-5">
              <div className="grid gap-4 md:grid-cols-2">
                <PlaceSearch
                  id="package-from"
                  label="From"
                  value={from}
                  onChange={(place) => {
                    setFrom(place);
                    setPlaceErrors((e) => ({ ...e, from: undefined }));
                  }}
                  error={placeErrors.from}
                />
                <PlaceSearch
                  id="package-to"
                  label="To"
                  value={to}
                  onChange={(place) => {
                    setTo(place);
                    setPlaceErrors((e) => ({ ...e, to: undefined }));
                  }}
                  error={placeErrors.to}
                />
              </div>
              <RouteMap places={places} height={220} />
            </div>
          </Card>

          <Card>
            <CardHeader title="Schedule" />
            <div className="grid gap-5 p-5">
              <fieldset>
                <legend className="mb-1.5 text-[13px] font-medium">
                  Trip type
                </legend>
                <div className="grid grid-cols-3 gap-2">
                  {tripTypes.map((option) => (
                    <label
                      key={option.value}
                      className={cn(
                        "cursor-pointer rounded-lg border px-3 py-2.5 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent",
                        tripType === option.value
                          ? "border-accent/60 bg-accent/[0.06]"
                          : "border-line-strong bg-surface-3 hover:border-fg-subtle/50",
                      )}
                    >
                      <input
                        type="radio"
                        value={option.value}
                        className="sr-only"
                        {...register("tripType")}
                      />
                      <span className="block text-[13px] font-medium">
                        {option.label}
                      </span>
                      <span className="hidden text-xs text-fg-muted sm:block">
                        {option.hint}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="grid gap-4 sm:grid-cols-2">
                {needsGoing && (
                  <Field label="Starting time" htmlFor="goingTime">
                    <Input
                      id="goingTime"
                      type="time"
                      {...register("goingTime")}
                    />
                  </Field>
                )}
                {needsComing && (
                  <Field label="Returning time" htmlFor="comingTime">
                    <Input
                      id="comingTime"
                      type="time"
                      {...register("comingTime")}
                    />
                  </Field>
                )}
              </div>
              <div className="grid gap-1.5">
                <p id="package-days" className="text-[13px] font-medium">
                  Days
                </p>
                <WeekdayPicker
                  value={weekdays}
                  onChange={(days) => {
                    setWeekdays(days);
                    setPlaceErrors((e) => ({ ...e, days: undefined }));
                  }}
                  labelledBy="package-days"
                  invalid={Boolean(placeErrors.days)}
                />
                {placeErrors.days && (
                  <p className="text-xs text-danger" role="alert">
                    {placeErrors.days}
                  </p>
                )}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Price and seats" />
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <Field label="Package length" htmlFor="packageLength">
                <Select id="packageLength" {...register("packageLength")}>
                  <option value="weekly">Weekly (7 days)</option>
                  <option value="days_15">15 days</option>
                  <option value="monthly">Monthly (30 days)</option>
                </Select>
              </Field>
              <Field
                label="Start date"
                htmlFor="startOffset"
                hint={
                  initial
                    ? "The start date can’t change after publishing."
                    : undefined
                }
              >
                <Select
                  {...fieldAria("startOffset", undefined, Boolean(initial))}
                  disabled={Boolean(initial)}
                  {...register("startOffset")}
                >
                  <option value="0">Today</option>
                  <option value="1">Tomorrow</option>
                  <option value="7">In 7 days</option>
                </Select>
              </Field>
              <Field
                label="Price per week"
                htmlFor="price"
                error={errors.price?.message}
                hint="Each passenger pays this per week."
              >
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-fg-subtle">
                    ৳
                  </span>
                  <Input
                    {...fieldAria("price", errors.price?.message, true)}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step={1}
                    className="pl-7 tabular"
                    {...register("price")}
                  />
                </div>
              </Field>
              <Field
                label="Seats offered"
                htmlFor="seats"
                error={errors.seats?.message}
                hint={
                  bookedSeats ? `${bookedSeats} already booked.` : "Up to 6."
                }
              >
                <Input
                  {...fieldAria("seats", errors.seats?.message, true)}
                  type="number"
                  inputMode="numeric"
                  min={Math.max(1, bookedSeats)}
                  max={6}
                  step={1}
                  className="tabular"
                  {...register("seats")}
                />
              </Field>
            </div>
          </Card>
        </div>

        <aside className="lg:sticky lg:top-8 lg:self-start">
          <Card>
            <CardHeader
              title="Summary"
              description="How passengers will see this package."
            />
            <dl className="mt-3 grid gap-3 border-t border-line p-5 text-[13px]">
              <div className="min-w-0">
                {from && to ? (
                  <RouteText from={from.name} to={to.name} />
                ) : (
                  <p className="text-fg-subtle">Choose a route</p>
                )}
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-fg-muted">Times</dt>
                <dd className="text-right">
                  {[
                    needsGoing &&
                      goingTime &&
                      `Out ${formatClockDisplay(goingTime)}`,
                    needsComing &&
                      comingTime &&
                      `Back ${formatClockDisplay(comingTime)}`,
                  ]
                    .filter(Boolean)
                    .join(" · ") || "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-fg-muted">Days</dt>
                <dd className="text-right">
                  {weekdays.length ? formatWeekdays(weekdays) : "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-fg-muted">Length</dt>
                <dd>{packageLengthLabel(packageLength ?? "monthly")}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-fg-muted">Runs</dt>
                <dd className="text-right">
                  {formatDate(startsAt)} – {formatDate(endsAt)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-fg-muted">Seats</dt>
                <dd className="tabular">{Number(seats) || "—"}</dd>
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-3 border-t border-line pt-3">
                <dt className="text-fg-muted">Price</dt>
                <dd className="text-lg font-semibold tabular">
                  {Number.isFinite(priceNumber) && priceNumber > 0
                    ? formatPricePerWeek(Math.round(priceNumber))
                    : "—"}
                </dd>
              </div>
            </dl>
            <div className="grid gap-2 border-t border-line p-5">
              {error && <Alert tone="error">{error}</Alert>}
              <Button
                type="submit"
                variant="primary"
                size="lg"
                block
                loading={isSubmitting}
              >
                {isSubmitting ? (
                  "Saving…"
                ) : initial ? (
                  <>
                    Save changes <Save />
                  </>
                ) : (
                  "Publish package"
                )}
              </Button>
              <Link
                href={initial ? `/app/packages/${initial.id}` : "/app/packages"}
                className={buttonVariants({ variant: "ghost", block: true })}
              >
                Cancel
              </Link>
            </div>
          </Card>
        </aside>
      </form>
    </>
  );
}
