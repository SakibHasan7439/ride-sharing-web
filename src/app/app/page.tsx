"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BellRing,
  Briefcase,
  CarFront,
  House,
  Inbox,
  MapPinned,
  Package,
  Plus,
  Search,
  Star,
} from "lucide-react";
import { RouteMap } from "@/components/map/RouteMap";
import { PlaceSearch } from "@/components/places/PlaceSearch";
import { RideRequestItem } from "@/components/rides/RideRequestItem";
import { RouteText } from "@/components/rides/RouteText";
import {
  PackageStatusBadge,
  RequestStatusBadge,
} from "@/components/rides/StatusBadge";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { useConfirm } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input, fieldAria } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { ListSkeleton } from "@/components/ui/skeleton";
import { useAction } from "@/hooks/useAction";
import { useAttention, type AttentionItem } from "@/hooks/useAttention";
import { useSavedPlaces } from "@/hooks/useSavedPlaces";
import { firstName, formatMoney, greeting } from "@/lib/format";
import { formatPricePerWeek, formatScheduleLine } from "@/lib/packages/labels";
import { useAuth } from "@/providers/AuthProvider";
import { useSession } from "@/providers/SessionProvider";
import type { Place } from "@/types/geo";
import type { RideRequest } from "@/types/ride";

function AttentionList({ items }: { items: AttentionItem[] }) {
  if (!items.length) return null;
  return (
    <Card className="mb-6 border-accent/25 bg-accent/[0.04]">
      <CardHeader
        icon={<BellRing />}
        title="Waiting on you"
        description={`${items.length} ${items.length === 1 ? "item needs" : "items need"} your response.`}
      />
      <ul className="mt-3 divide-y divide-line border-t border-line">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex items-center justify-between gap-4 px-5 py-3"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{item.title}</p>
              <p className="truncate text-xs text-fg-muted">
                {item.description}
              </p>
            </div>
            <Link
              href={item.href}
              className={buttonVariants({ variant: "primary", size: "sm" })}
            >
              {item.cta}
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Stat({
  label,
  value,
  detail,
  href,
}: {
  label: string;
  value: string | number;
  detail?: string;
  href?: string;
}) {
  const body = (
    <>
      <p className="text-xs text-fg-muted">{label}</p>
      <p className="mt-1.5 text-2xl font-semibold tracking-tight tabular">
        {value}
      </p>
      {detail && <p className="mt-1 text-xs text-fg-subtle">{detail}</p>}
    </>
  );
  return href ? (
    <Link
      href={href}
      className="group relative rounded-xl border border-line bg-surface p-4 transition-colors hover:border-line-strong hover:bg-surface-2"
    >
      {body}
      <ArrowUpRight
        className="absolute top-4 right-4 size-4 text-fg-subtle opacity-0 transition-opacity group-hover:opacity-100"
        aria-hidden="true"
      />
    </Link>
  ) : (
    <div className="rounded-xl border border-line bg-surface p-4">{body}</div>
  );
}

function PassengerHome() {
  const {
    myActiveRequest,
    matchedPackages,
    findARide,
    nearbyDrivers,
    packagesReady,
    createRequest,
  } = useSession();
  const saved = useSavedPlaces();
  const { busy, run } = useAction();
  const [from, setFrom] = useState<Place | null>(null);
  const [to, setTo] = useState<Place | null>(null);
  const [fare, setFare] = useState("300");
  const [errors, setErrors] = useState<{
    from?: string;
    to?: string;
    fare?: string;
  }>({});
  const places = [from, to].filter((place): place is Place => Boolean(place));
  const quickPlaces = [saved.home, saved.work, ...saved.shortcuts]
    .filter((row) => row != null)
    .slice(0, 4);

  async function requestRide(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: typeof errors = {};
    if (!from) next.from = "Choose where your ride should start.";
    if (!to) next.to = "Choose where you are going.";
    if (from && to && from.id === to.id)
      next.to = "Pickup and destination must be different.";
    const amount = Number(fare);
    if (!Number.isFinite(amount) || amount < 1)
      next.fare = "Enter a fare of at least ৳1.";
    setErrors(next);
    if (Object.keys(next).length || !from || !to) return;
    const ok = await run(
      "request",
      () =>
        createRequest({ pickup: from, dropoff: to, fare: Math.round(amount) }),
      {
        success: "Ride requested",
        successDetail:
          "Drivers can see your request now. You’ll confirm once one accepts.",
        error: "Could not request your ride",
      },
    );
    if (ok) {
      setFrom(null);
      setTo(null);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="grid content-start gap-6">
        {myActiveRequest && (
          <Card>
            <CardHeader
              icon={<CarFront />}
              title="Your current ride"
              action={
                <RequestStatusBadge
                  status={myActiveRequest.status}
                  role="passenger"
                />
              }
            />
            <CardBody className="flex flex-col gap-4 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1">
                <RouteText
                  from={myActiveRequest.pickup.name}
                  to={myActiveRequest.dropoff.name}
                />
                <p className="text-xs text-fg-muted">
                  {myActiveRequest.driverName
                    ? `Driver: ${myActiveRequest.driverName}`
                    : "Visible to drivers now"}{" "}
                  ·{" "}
                  <span className="tabular">
                    {formatMoney(
                      myActiveRequest.fare,
                      myActiveRequest.currency,
                    )}
                  </span>
                </p>
              </div>
              <Link
                href={
                  myActiveRequest.status === "confirmed"
                    ? `/app/chat/${myActiveRequest.id}`
                    : "/app/rides"
                }
                className={buttonVariants({ size: "sm" })}
              >
                {myActiveRequest.status === "confirmed"
                  ? "Open chat"
                  : "Manage ride"}{" "}
                <ArrowRight />
              </Link>
            </CardBody>
          </Card>
        )}

        <Card id="request-ride" className="scroll-mt-20">
          <CardHeader
            title="Request a ride"
            description="Post a one-off trip. Drivers on Jatriya can accept it, then you confirm."
          />
          <form onSubmit={requestRide} noValidate className="grid gap-4 p-5">
            <div className="grid gap-4 md:grid-cols-2">
              <PlaceSearch
                label="Pickup"
                value={from}
                onChange={(place) => {
                  setFrom(place);
                  setErrors((e) => ({ ...e, from: undefined }));
                }}
                placeholder="Where should we pick you up?"
                error={errors.from}
              />
              <PlaceSearch
                label="Destination"
                value={to}
                onChange={(place) => {
                  setTo(place);
                  setErrors((e) => ({ ...e, to: undefined }));
                }}
                placeholder="Where are you going?"
                error={errors.to}
              />
            </div>
            {quickPlaces.length > 0 && !to && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-fg-subtle">Go to</span>
                {quickPlaces.map((row) => (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => setTo(row.place)}
                    className="inline-flex h-7 items-center gap-1.5 rounded-full border border-line-strong bg-surface-2 px-2.5 text-xs text-fg-muted transition-colors hover:border-accent/50 hover:text-fg"
                  >
                    {row.kind === "home" ? (
                      <House className="size-3" />
                    ) : row.kind === "work" ? (
                      <Briefcase className="size-3" />
                    ) : (
                      <Star className="size-3" />
                    )}{" "}
                    {row.label}
                  </button>
                ))}
              </div>
            )}
            <RouteMap places={places} height={220} />
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <Field
                label="Your fare offer"
                htmlFor="fare"
                error={errors.fare}
                className="sm:w-48"
              >
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-fg-subtle">
                    ৳
                  </span>
                  <Input
                    {...fieldAria("fare", errors.fare)}
                    inputMode="numeric"
                    className="pl-7 tabular"
                    value={fare}
                    onChange={(event) =>
                      setFare(event.target.value.replace(/[^\d]/g, ""))
                    }
                  />
                </div>
              </Field>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={busy === "request"}
                className="sm:ml-auto"
              >
                {busy === "request" ? (
                  "Sending request…"
                ) : (
                  <>
                    Request ride <ArrowRight />
                  </>
                )}
              </Button>
            </div>
          </form>
        </Card>
      </div>

      <div className="grid content-start gap-6">
        <Card>
          <CardHeader
            title="Commute matches"
            description={
              findARide
                ? `${findARide.from.name} → ${findARide.to.name}`
                : "Weekly packages that fit your route."
            }
            action={
              <Link
                href="/app/packages"
                className="text-xs text-fg-muted hover:text-accent"
              >
                View all
              </Link>
            }
          />
          {!packagesReady ? (
            <ListSkeleton rows={2} label="Loading matches" />
          ) : !findARide ? (
            <EmptyState
              compact
              icon={<Search />}
              title="Tell us your commute"
              description="Save your daily route and days to see matching packages."
              action={
                <Link
                  href="/app/packages"
                  className={buttonVariants({ size: "sm", variant: "primary" })}
                >
                  Set commute
                </Link>
              }
            />
          ) : matchedPackages.length === 0 ? (
            <EmptyState
              compact
              icon={<Package />}
              title="No matches yet"
              description="We’ll show packages here as drivers publish routes near yours."
            />
          ) : (
            <ul className="mt-3 divide-y divide-line border-t border-line">
              {matchedPackages.slice(0, 3).map((match) => (
                <li key={match.pkg.id}>
                  <Link
                    href={`/app/packages/${match.pkg.id}`}
                    className="block px-5 py-3.5 transition-colors hover:bg-surface-2"
                  >
                    <RouteText
                      from={match.pkg.from.name}
                      to={match.pkg.to.name}
                    />
                    <p className="mt-1 flex items-center justify-between gap-2 text-xs text-fg-muted">
                      <span className="tabular">
                        {formatPricePerWeek(
                          match.pkg.pricePerWeek,
                          match.pkg.currency,
                        )}
                      </span>
                      <Badge
                        tone={
                          match.tier === "great"
                            ? "success"
                            : match.tier === "good"
                              ? "accent"
                              : "neutral"
                        }
                        className="capitalize"
                      >
                        {match.tier} match
                      </Badge>
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Drivers on Jatriya"
            description="Drivers with a complete vehicle profile."
          />
          {nearbyDrivers.length === 0 ? (
            <EmptyState
              compact
              icon={<CarFront />}
              title="No drivers listed yet"
              description="Driver profiles appear here as they join."
            />
          ) : (
            <ul className="mt-3 divide-y divide-line border-t border-line">
              {nearbyDrivers.slice(0, 5).map((driver) => (
                <li key={driver.id}>
                  <Link
                    href={`/app/profile/${driver.id}`}
                    className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-surface-2"
                  >
                    <Avatar name={driver.fullName} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {driver.fullName}
                      </span>
                      <span className="block truncate text-xs text-fg-muted">
                        {driver.vehicle.makeModel} · {driver.vehicle.color}
                      </span>
                    </span>
                    {driver.rating != null ? (
                      <span className="inline-flex items-center gap-1 text-xs text-fg-muted tabular">
                        <Star
                          className="size-3 fill-warning text-warning"
                          aria-hidden="true"
                        />
                        {driver.rating.toFixed(1)}
                      </span>
                    ) : (
                      <Badge>New</Badge>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Link
          href="/app/services"
          className="flex items-center gap-3 rounded-xl border border-line bg-surface p-4 transition-colors hover:border-line-strong hover:bg-surface-2"
        >
          <span className="grid size-9 place-items-center rounded-lg bg-surface-2 text-accent">
            <MapPinned className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium">Saved places</span>
            <span className="block text-xs text-fg-muted">
              {saved.ready &&
              (saved.home || saved.work || saved.shortcuts.length)
                ? `${[saved.home, saved.work].filter(Boolean).length + saved.shortcuts.length} saved on this browser`
                : "Add home and work for one-tap booking"}
            </span>
          </span>
          <ArrowRight className="size-4 text-fg-subtle" />
        </Link>
      </div>
    </div>
  );
}

function DriverHome({ now, viewerId }: { now: number; viewerId: string }) {
  const {
    openRequests,
    myPackages,
    packagesReady,
    pendingSeatRequests,
    acceptRequest,
    rejectRequest,
    respondToRequest,
  } = useSession();
  const confirm = useConfirm();
  const { busy, run } = useAction();
  const live = myPackages.filter(
    (pkg) => pkg.status === "live" && pkg.endsAt >= now,
  );
  const totalSeats = live.reduce((sum, pkg) => sum + pkg.seats, 0);
  const filledSeats = live.reduce(
    (sum, pkg) => sum + (pkg.seats - pkg.seatsLeft),
    0,
  );
  const waitingAsks = pendingSeatRequests.filter(
    (ask) => ask.status === "open",
  ).length;

  async function decline(request: RideRequest) {
    const ok = await confirm({
      title: "Decline this confirmation request?",
      description:
        "The passenger can choose another interested rider after you decline.",
      confirmLabel: "Decline confirmation",
      tone: "danger",
    });
    if (ok)
      await run(`decline:${request.id}`, () => rejectRequest(request.id), {
        success: "Request declined",
      });
  }

  function respond(request: RideRequest, interested: boolean) {
    void run(
      `interest:${request.id}:${interested ? "yes" : "no"}`,
      () => respondToRequest(request.id, interested),
      {
        success: interested ? "Interest sent" : "Response saved",
        successDetail: interested
          ? "The passenger can now consider your profile."
          : "You can change your response while the request is open.",
      },
    );
  }

  return (
    <>
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Live packages"
          value={packagesReady ? live.length : "–"}
          detail={`${myPackages.filter((pkg) => pkg.status === "paused").length} paused`}
          href="/app/packages"
        />
        <Stat
          label="Seats filled"
          value={packagesReady ? `${filledSeats}/${totalSeats}` : "–"}
          detail="Across live packages"
        />
        <Stat
          label="Join requests"
          value={waitingAsks}
          detail="Waiting for your answer"
          href="/app/packages"
        />
        <Stat
          label="Open ride requests"
          value={openRequests.length}
          detail="From passengers now"
          href="/app/rides"
        />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Card>
          <CardHeader
            icon={<Inbox />}
            title="Ride requests"
            description="Mark requests you’re interested in. Passengers choose a rider before sending a confirmation."
            action={
              openRequests.length > 0 && (
                <Badge tone="warning">{openRequests.length} open</Badge>
              )
            }
          />
          {openRequests.length === 0 ? (
            <EmptyState
              icon={<Inbox />}
              title="You’re all caught up"
              description="New passenger requests appear here in real time."
            />
          ) : (
            <ul className="mt-3 divide-y divide-line border-t border-line">
              {openRequests.slice(0, 6).map((request) => (
                <RideRequestItem
                  key={request.id}
                  request={request}
                  role="driver"
                  viewerId={viewerId}
                  busy={busy}
                  now={now}
                  onInterest={(item, interested) => respond(item, interested)}
                  onAccept={(item) =>
                    void run(
                      `accept:${item.id}`,
                      () => acceptRequest(item.id),
                      {
                        success: "Ride accepted",
                        successDetail:
                          "We’ll let you chat once the passenger confirms.",
                      },
                    )
                  }
                  onDecline={(item) => void decline(item)}
                />
              ))}
            </ul>
          )}
          {openRequests.length > 6 && (
            <div className="border-t border-line px-5 py-3">
              <Link
                href="/app/rides"
                className="text-[13px] text-accent hover:underline"
              >
                See all {openRequests.length} requests
              </Link>
            </div>
          )}
        </Card>

        <Card className="self-start">
          <CardHeader
            icon={<Package />}
            title="Your packages"
            action={
              <Link
                href="/app/packages/new"
                className={buttonVariants({ size: "sm" })}
              >
                <Plus /> New
              </Link>
            }
          />
          {!packagesReady ? (
            <ListSkeleton rows={3} label="Loading packages" />
          ) : myPackages.length === 0 ? (
            <EmptyState
              compact
              icon={<Package />}
              title="Publish your first package"
              description="Share a route you drive regularly and offer spare seats at a weekly price."
              action={
                <Link
                  href="/app/packages/new"
                  className={buttonVariants({ variant: "primary", size: "sm" })}
                >
                  Create package
                </Link>
              }
            />
          ) : (
            <ul className="mt-3 divide-y divide-line border-t border-line">
              {myPackages.slice(0, 5).map((pkg) => (
                <li key={pkg.id}>
                  <Link
                    href={`/app/packages/${pkg.id}`}
                    className="block px-5 py-3.5 transition-colors hover:bg-surface-2"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <RouteText from={pkg.from.name} to={pkg.to.name} />
                      <PackageStatusBadge
                        status={pkg.status}
                        expired={pkg.status === "live" && pkg.endsAt < now}
                      />
                    </div>
                    <p className="mt-1 truncate text-xs text-fg-muted">
                      {formatScheduleLine(pkg)} · {pkg.seatsLeft} of {pkg.seats}{" "}
                      seats open
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

export default function HomePage() {
  const { user } = useAuth();
  const { profile } = useSession();
  const attention = useAttention();
  const [now] = useState(() => Date.now());
  const [hello] = useState(() => greeting(new Date().getHours()));
  const name =
    firstName(profile?.fullName) || firstName(user?.displayName) || "there";
  const driver = profile?.role === "driver";

  return (
    <>
      <PageHeader
        title={`${hello}, ${name}`}
        description={
          driver
            ? "Here’s what’s happening with your rides and packages."
            : "Request a ride, or find a weekly package for your commute."
        }
        actions={
          driver ? (
            <Link
              href="/app/packages/new"
              className={buttonVariants({ variant: "primary" })}
            >
              <Plus /> New package
            </Link>
          ) : (
            <Link href="/app/packages" className={buttonVariants()}>
              <Package /> Find a package
            </Link>
          )
        }
      />
      <AttentionList items={attention.items} />
      {driver ? (
        <DriverHome now={now} viewerId={profile?.uid ?? ""} />
      ) : (
        <PassengerHome />
      )}
    </>
  );
}
