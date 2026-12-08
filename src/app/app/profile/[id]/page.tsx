"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Car,
  MessagesSquare,
  Motorbike,
  Package,
  Star,
  UserRound,
} from "lucide-react";
import { RouteText } from "@/components/rides/RouteText";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { formatPricePerWeek, formatScheduleLine } from "@/lib/packages/labels";
import { useSession } from "@/providers/SessionProvider";

export default function PublicProfilePage() {
  const params = useParams<{ id: string }>();
  const {
    profile: me,
    getPublicProfile,
    packages,
    seatRequests,
    requests,
  } = useSession();
  const person = getPublicProfile(params.id);

  if (!person) {
    return (
      <Card>
        <EmptyState
          icon={<UserRound />}
          title="Profile not found"
          description="This account isn’t available."
          action={
            <Link href="/app" className={buttonVariants({ size: "sm" })}>
              Back to home
            </Link>
          }
        />
      </Card>
    );
  }

  const isMe = me?.uid === person.id;
  const livePackages =
    person.role === "driver"
      ? packages.filter(
          (pkg) =>
            pkg.riderId === person.id &&
            pkg.status === "live" &&
            pkg.seatsLeft > 0,
        )
      : [];
  // A shared confirmed trip unlocks the chat link (same rule as the chat list).
  const sharedThread =
    seatRequests.find(
      (seat) =>
        seat.status === "confirmed" &&
        ((seat.passengerId === me?.uid && seat.riderId === person.id) ||
          (seat.riderId === me?.uid && seat.passengerId === person.id)),
    )?.id ??
    requests.find(
      (request) =>
        request.status === "confirmed" &&
        ((request.passengerId === me?.uid && request.driverId === person.id) ||
          (request.driverId === me?.uid && request.passengerId === person.id)),
    )?.id;

  return (
    <>
      <PageHeader
        back={{ href: "/app", label: "Home" }}
        title={
          isMe
            ? "Your public profile"
            : `${person.role === "driver" ? "Driver" : "Passenger"} profile`
        }
        description={isMe ? "This is how other riders see you." : undefined}
      />
      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <Card className="self-start">
          <div className="flex flex-col items-center px-5 pt-8 pb-6 text-center">
            <Avatar name={person.fullName} size="xl" />
            <h2 className="mt-4 text-lg font-semibold">{person.fullName}</h2>
            <div className="mt-2 flex flex-wrap justify-center gap-1.5">
              <Badge tone="accent" className="capitalize">
                {person.role}
              </Badge>
              {person.rating != null ? (
                <Badge>
                  <Star className="fill-warning text-warning" />{" "}
                  {person.rating.toFixed(1)}
                </Badge>
              ) : (
                <Badge>New on Jatriya</Badge>
              )}
            </div>
            {person.bio && (
              <p className="mt-4 text-[13px] leading-relaxed text-fg-muted">
                {person.bio}
              </p>
            )}
          </div>
          <dl className="grid divide-y divide-line border-t border-line text-[13px]">
            {person.trips > 0 && (
              <div className="flex justify-between px-5 py-3">
                <dt className="text-fg-muted">Trips</dt>
                <dd className="font-medium tabular">{person.trips}</dd>
              </div>
            )}
            {person.memberSince && (
              <div className="flex justify-between px-5 py-3">
                <dt className="text-fg-muted">Member since</dt>
                <dd className="font-medium">{person.memberSince}</dd>
              </div>
            )}
            {person.vehicle && (
              <div className="flex items-center justify-between gap-3 px-5 py-3">
                <dt className="flex items-center gap-2 text-fg-muted">
                  {person.vehicleType === "bike" ? (
                    <Motorbike className="size-4" />
                  ) : (
                    <Car className="size-4" />
                  )}{" "}
                  Vehicle
                </dt>
                <dd className="truncate text-right font-medium">
                  {person.vehicle.makeModel} · {person.vehicle.color}
                </dd>
              </div>
            )}
          </dl>
          {sharedThread && !isMe && (
            <div className="border-t border-line p-4">
              <Link
                href={`/app/chat/${sharedThread}`}
                className={buttonVariants({ variant: "primary", block: true })}
              >
                <MessagesSquare /> Message {person.fullName.split(" ")[0]}
              </Link>
            </div>
          )}
        </Card>

        {person.role === "driver" && (
          <Card className="self-start">
            <CardHeader
              icon={<Package />}
              title="Available packages"
              description={
                livePackages.length
                  ? "Live packages with open seats."
                  : undefined
              }
            />
            {livePackages.length === 0 ? (
              <EmptyState
                compact
                title="No open packages right now"
                description={
                  isMe
                    ? "Publish a package to show it here."
                    : "Check back later for new routes from this driver."
                }
              />
            ) : (
              <ul className="mt-3 divide-y divide-line border-t border-line">
                {livePackages.map((pkg) => (
                  <li key={pkg.id}>
                    <Link
                      href={`/app/packages/${pkg.id}`}
                      className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-surface-2"
                    >
                      <span className="min-w-0 space-y-1">
                        <RouteText from={pkg.from.name} to={pkg.to.name} />
                        <span className="block truncate text-xs text-fg-muted">
                          {formatScheduleLine(pkg)}
                        </span>
                      </span>
                      <span className="shrink-0 text-sm font-medium tabular">
                        {formatPricePerWeek(pkg.pricePerWeek, pkg.currency)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}
      </div>
    </>
  );
}
