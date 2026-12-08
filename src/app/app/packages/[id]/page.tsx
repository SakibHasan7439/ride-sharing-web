"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import {
  CalendarDays,
  CalendarRange,
  Car,
  Check,
  Clock3,
  MessagesSquare,
  Motorbike,
  Package,
  Pause,
  Pencil,
  Play,
  Square,
  Users,
} from "lucide-react";
import { RouteMap } from "@/components/map/RouteMap";
import { SeatAskItem } from "@/components/packages/SeatAskItem";
import { RouteStack } from "@/components/rides/RouteText";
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
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { useAction } from "@/hooks/useAction";
import { useSeatAskActions } from "@/hooks/useSeatAskActions";
import { isPackageJoinable } from "@/lib/firebase/packages";
import { formatDate } from "@/lib/format";
import {
  formatPricePerWeek,
  formatScheduleLine,
  formatWeekdays,
  packageLengthLabel,
  seatsLeftLabel,
  tripTypeLabel,
} from "@/lib/packages/labels";
import { useSession } from "@/providers/SessionProvider";

function Detail({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 text-fg-subtle [&_svg]:size-4" aria-hidden="true">
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-xs text-fg-subtle">{label}</dt>
        <dd className="mt-0.5 text-sm text-fg">{value}</dd>
      </div>
    </div>
  );
}

export default function PackageDetailPage() {
  const params = useParams<{ id: string }>();
  const {
    profile,
    packages,
    packagesReady,
    findARide,
    seatRequests,
    getPublicProfile,
    pausePackage,
    resumePackage,
    endPackage,
  } = useSession();
  const seatActions = useSeatAskActions();
  const confirm = useConfirm();
  const { busy, run } = useAction();
  const [now] = useState(() => Date.now());
  const pkg = packages.find((item) => item.id === params.id);

  if (!pkg && !packagesReady) {
    return (
      <div className="grid gap-6" role="status" aria-label="Loading package">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    );
  }
  if (!pkg) {
    return (
      <Card>
        <EmptyState
          icon={<Package />}
          title="Package not found"
          description="It may have been removed by the driver."
          action={
            <Link
              href="/app/packages"
              className={buttonVariants({ variant: "primary", size: "sm" })}
            >
              Back to packages
            </Link>
          }
        />
      </Card>
    );
  }

  const owner = profile?.role === "driver" && profile.uid === pkg.riderId;
  const passenger = profile?.role === "passenger";
  const expired = pkg.status === "live" && pkg.endsAt < now;
  const myAsk = seatRequests.find(
    (item) =>
      item.packageId === pkg.id &&
      item.passengerId === profile?.uid &&
      ["open", "accepted_by_driver", "confirmed"].includes(item.status),
  );
  const otherActiveAsk =
    passenger &&
    seatRequests.some(
      (item) =>
        item.passengerId === profile?.uid &&
        item.packageId !== pkg.id &&
        ["open", "accepted_by_driver", "confirmed"].includes(item.status),
    );
  const riderAsks = owner
    ? seatRequests.filter(
        (item) =>
          item.packageId === pkg.id &&
          item.riderId === profile?.uid &&
          ["open", "accepted_by_driver"].includes(item.status),
      )
    : [];
  const confirmedRiders = owner
    ? seatRequests.filter(
        (item) => item.packageId === pkg.id && item.status === "confirmed",
      )
    : [];
  const rider = getPublicProfile(pkg.riderId);
  const sharedDays = findARide
    ? pkg.weekdays.filter((day) => findARide.weekdays.includes(day)).length
    : null;
  const joinable = isPackageJoinable(pkg, now);

  async function end() {
    if (!pkg) return;
    if (
      await confirm({
        title: "End this package?",
        description:
          "Open and accepted asks will be cancelled and reserved seats released. Ended packages can’t be restarted.",
        confirmLabel: "End package",
        tone: "danger",
      })
    ) {
      await run("end", () => endPackage(pkg.id), { success: "Package ended" });
    }
  }

  async function pause() {
    if (!pkg) return;
    if (
      await confirm({
        title: "Pause this package?",
        description:
          "Passengers won’t be able to ask to join, and open asks will be cancelled. Confirmed passengers keep their seats.",
        confirmLabel: "Pause package",
      })
    ) {
      await run("pause", () => pausePackage(pkg.id), {
        success: "Package paused",
      });
    }
  }

  return (
    <>
      <PageHeader
        back={{ href: "/app/packages", label: "Packages" }}

        title={
          <>
            {pkg.from.name} <span className="text-fg-subtle">→</span>{" "}
            {pkg.to.name}
          </>
        }
        description={`${tripTypeLabel(pkg.tripType)} · ${packageLengthLabel(pkg.packageLength)}`}
        actions={<PackageStatusBadge status={pkg.status} expired={expired} />}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid content-start gap-6">
          <Card className="overflow-hidden">
            <RouteMap
              places={[pkg.from, pkg.to]}
              height={280}
              className="rounded-none border-0 border-b border-line"
            />
            <CardBody className="grid gap-6 sm:grid-cols-2">
              <RouteStack
                from={pkg.from.name}
                fromDetail={pkg.from.subtitle}
                to={pkg.to.name}
                toDetail={pkg.to.subtitle}
              />
              <dl className="grid content-start gap-4">
                <Detail
                  icon={<Clock3 />}
                  label="Schedule"
                  value={formatScheduleLine(pkg)}
                />
                <Detail
                  icon={<CalendarDays />}
                  label="Days"
                  value={
                    <>
                      {formatWeekdays(pkg.weekdays)}
                      {sharedDays != null && passenger && (
                        <span className="block text-xs text-accent">
                          {sharedDays} of your commute days
                        </span>
                      )}
                    </>
                  }
                />
                <Detail
                  icon={<CalendarRange />}
                  label="Runs"
                  value={`${formatDate(pkg.startsAt)} – ${formatDate(pkg.endsAt)}`}
                />
              </dl>
            </CardBody>
          </Card>

          {owner && (
            <Card>
              <CardHeader
                title="Join requests"
                description="Accepting reserves a seat until the passenger confirms."
                action={
                  riderAsks.length > 0 && (
                    <Badge tone="warning">{riderAsks.length}</Badge>
                  )
                }
              />
              {riderAsks.length === 0 ? (
                <EmptyState
                  compact
                  icon={<Users />}
                  title="No pending requests"
                  description="New asks for this package appear here in real time."
                />
              ) : (
                <ul className="mt-3 divide-y divide-line border-t border-line">
                  {riderAsks.map((ask) => (
                    <SeatAskItem
                      key={ask.id}
                      ask={ask}
                      busy={seatActions.busy}
                      now={now}
                      showRoute={false}
                      onAccept={(item) => void seatActions.accept(item)}
                      onDecline={(item) => void seatActions.decline(item)}
                      onWithdraw={(item) => void seatActions.withdraw(item)}
                    />
                  ))}
                </ul>
              )}
            </Card>
          )}

          {owner && confirmedRiders.length > 0 && (
            <Card>
              <CardHeader title="Confirmed passengers" />
              <ul className="mt-3 divide-y divide-line border-t border-line">
                {confirmedRiders.map((ask) => (
                  <li
                    key={ask.id}
                    className="flex items-center gap-3 px-5 py-3"
                  >
                    <Avatar name={ask.passengerName} size="sm" />
                    <Link
                      href={`/app/profile/${ask.passengerId}`}
                      className="min-w-0 flex-1 truncate text-sm font-medium hover:underline"
                    >
                      {ask.passengerName}
                    </Link>
                    <Link
                      href={`/app/chat/${ask.id}`}
                      className={buttonVariants({ size: "sm" })}
                    >
                      <MessagesSquare /> Chat
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        <aside className="grid content-start gap-6">
          <Card>
            <CardBody className="grid gap-5">
              <div>
                <p className="text-xs text-fg-subtle">Weekly price</p>
                <p className="mt-1 text-3xl font-semibold tracking-tight tabular">
                  {formatPricePerWeek(pkg.pricePerWeek, pkg.currency).replace(
                    " / week",
                    "",
                  )}
                  <span className="text-base font-normal text-fg-muted">
                    {" "}
                    / week
                  </span>
                </p>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-2.5 text-[13px]">
                <span className="flex items-center gap-2 text-fg-muted">
                  <Users className="size-4" aria-hidden="true" /> Seats
                </span>
                <span className="font-medium tabular">
                  {seatsLeftLabel(pkg.seatsLeft, pkg.seats)}{" "}
                  <span className="font-normal text-fg-subtle">
                    of {pkg.seats}
                  </span>
                </span>
              </div>

              {owner ? (
                <div className="grid gap-2">
                  {pkg.status !== "ended" && !expired && (
                    <Link
                      href={`/app/packages/${pkg.id}/edit`}
                      className={buttonVariants({ block: true })}
                    >
                      <Pencil /> Edit package
                    </Link>
                  )}
                  {pkg.status === "live" && !expired && (
                    <Button
                      block
                      disabled={Boolean(busy)}
                      loading={busy === "pause"}
                      onClick={() => void pause()}
                    >
                      <Pause /> Pause
                    </Button>
                  )}
                  {pkg.status === "paused" && (
                    <Button
                      block
                      variant="primary"
                      disabled={Boolean(busy)}
                      loading={busy === "resume"}
                      onClick={() =>
                        void run("resume", () => resumePackage(pkg.id), {
                          success: "Package is live again",
                        })
                      }
                    >
                      <Play /> Make live
                    </Button>
                  )}
                  {pkg.status !== "ended" && (
                    <Button
                      block
                      variant="danger"
                      disabled={Boolean(busy)}
                      loading={busy === "end"}
                      onClick={() => void end()}
                    >
                      <Square /> End package
                    </Button>
                  )}
                </div>
              ) : passenger && myAsk ? (
                <div className="grid gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] text-fg-muted">Your ask</span>
                    <RequestStatusBadge
                      status={myAsk.status}
                      role="passenger"
                    />
                  </div>
                  <p className="text-[13px] leading-relaxed text-fg-muted">
                    {myAsk.status === "open"
                      ? "Waiting for the driver to accept."
                      : myAsk.status === "accepted_by_driver"
                        ? "A seat is reserved for you. Confirm to lock it in and open the chat."
                        : "Your seat is confirmed."}
                  </p>
                  {myAsk.status === "accepted_by_driver" && (
                    <Button
                      variant="primary"
                      block
                      loading={seatActions.busy === `confirm:${myAsk.id}`}
                      disabled={Boolean(seatActions.busy)}
                      onClick={() => void seatActions.confirmSeat(myAsk)}
                    >
                      <Check /> Confirm seat
                    </Button>
                  )}
                  {myAsk.status === "confirmed" && (
                    <Link
                      href={`/app/chat/${myAsk.id}`}
                      className={buttonVariants({
                        variant: "primary",
                        block: true,
                      })}
                    >
                      <MessagesSquare /> Open chat
                    </Link>
                  )}
                  <Button
                    variant="ghost"
                    block
                    className="text-fg-subtle hover:text-danger"
                    disabled={Boolean(seatActions.busy)}
                    loading={seatActions.busy === `cancel:${myAsk.id}`}
                    onClick={() => void seatActions.cancelAsk(myAsk)}
                  >
                    Cancel ask
                  </Button>
                </div>
              ) : passenger ? (
                <div className="grid gap-2">
                  <Button
                    variant="primary"
                    size="lg"
                    block
                    disabled={!joinable || Boolean(otherActiveAsk)}
                    loading={seatActions.busy === `join:${pkg.id}`}
                    onClick={() => void seatActions.join(pkg.id, pkg.riderName)}
                  >
                    {joinable ? "Ask to join" : "Not accepting requests"}
                  </Button>
                  <p className="text-xs leading-relaxed text-fg-subtle">
                    {otherActiveAsk
                      ? "You already have an active ask on another package. Cancel it first to ask here."
                      : joinable
                        ? "The driver reviews your ask. You confirm after they accept, and then chat opens."
                        : expired
                          ? "This package has reached its end date."
                          : pkg.seatsLeft <= 0
                            ? "All seats are taken."
                            : `This package is ${pkg.status}.`}
                  </p>
                </div>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader as="h3" title={owner ? "Your listing" : "Driver"} />
            <CardBody className="grid gap-4 pt-4">
              <Link
                href={`/app/profile/${pkg.riderId}`}
                className="flex items-center gap-3 rounded-lg"
              >
                <Avatar name={pkg.riderName} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium hover:underline">
                    {pkg.riderName}
                  </span>
                  <span className="block text-xs text-fg-muted">
                    {rider?.rating != null
                      ? `★ ${rider.rating.toFixed(1)}`
                      : "New driver"}
                    {rider?.trips ? ` · ${rider.trips} trips` : ""}
                  </span>
                </span>
              </Link>
              <p className="flex items-center gap-2 text-[13px] text-fg-muted">
                {pkg.vehicleType === "bike" ? (
                  <Motorbike className="size-4" aria-hidden="true" />
                ) : (
                  <Car className="size-4" aria-hidden="true" />
                )}
                {rider?.vehicle
                  ? `${rider.vehicle.makeModel} · ${rider.vehicle.color}`
                  : pkg.vehicleType === "bike"
                    ? "Motorcycle"
                    : "Car"}
              </p>
            </CardBody>
          </Card>
        </aside>
      </div>
    </>
  );
}
