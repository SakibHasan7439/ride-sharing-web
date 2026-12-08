"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, MessagesSquare, UserRound, X } from "lucide-react";
import { ProfileDetailsDialog } from "@/components/rides/ProfileDetailsDialog";
import { RequestStatusBadge } from "@/components/rides/StatusBadge";
import { RouteText } from "@/components/rides/RouteText";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatMoney, formatRelative } from "@/lib/format";
import type { RideRequest, UserRole } from "@/types/ride";

type Handlers = {
  onAccept?: (request: RideRequest) => void;
  onDecline?: (request: RideRequest) => void;
  onConfirm?: (request: RideRequest) => void;
  onCancel?: (request: RideRequest) => void;
};

/** One ride request with the actions available to the viewer at its current status. */
export function RideRequestItem({
  request,
  role,
  busy,
  now,
  ...handlers
}: {
  request: RideRequest;
  role: UserRole;
  busy: string | null;
  now: number;
} & Handlers) {
  const [profileOpen, setProfileOpen] = useState(false);
  const disabled = Boolean(busy);
  const counterpart =
    role === "driver"
      ? request.passengerName
      : request.driverName || "No driver yet";
  const active =
    request.status === "open" ||
    request.status === "accepted_by_driver" ||
    request.status === "confirmed";

  return (
    <li className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1.5">
        <RouteText from={request.pickup.name} to={request.dropoff.name} />
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-fg-muted">
          <span>
            {role === "driver" ? "Passenger" : "Driver"}:{" "}
            <span className="text-fg">{counterpart}</span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular font-medium text-fg">
            {formatMoney(request.fare, request.currency)}
          </span>
          <span aria-hidden="true">·</span>
          <time dateTime={new Date(request.createdAt).toISOString()}>
            {formatRelative(request.createdAt, now)}
          </time>
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
        <RequestStatusBadge status={request.status} role={role} />
        {(role === "driver" || request.driverId) && (
          <Button size="sm" variant="secondary" onClick={() => setProfileOpen(true)}>
            <UserRound /> View {role === "driver" ? "Passenger" : "Rider"} Details
          </Button>
        )}
        {role === "driver" &&
          request.status === "open" &&
          handlers.onAccept && (
            <>
              <Button
                size="sm"
                variant="ghost"
                disabled={disabled}
                loading={busy === `decline:${request.id}`}
                onClick={() => handlers.onDecline?.(request)}
              >
                <X /> Decline
              </Button>
              <Button
                size="sm"
                variant="primary"
                disabled={disabled}
                loading={busy === `accept:${request.id}`}
                onClick={() => handlers.onAccept?.(request)}
              >
                <Check /> Accept
              </Button>
            </>
          )}
        {role === "passenger" &&
          request.status === "accepted_by_driver" &&
          handlers.onConfirm && (
            <Button
              size="sm"
              variant="primary"
              disabled={disabled}
              loading={busy === `confirm:${request.id}`}
              onClick={() => handlers.onConfirm?.(request)}
            >
              <Check /> Confirm ride
            </Button>
          )}
        {request.status === "confirmed" && (
          <Link
            href={`/app/chat/${request.id}`}
            className={buttonVariants({ size: "sm" })}
          >
            <MessagesSquare /> Chat
          </Link>
        )}
        {active &&
          handlers.onCancel &&
          (role === "passenger" || request.status !== "open") && (
            <Button
              size="sm"
              variant="ghost"
              className="text-fg-subtle hover:text-danger"
              disabled={disabled}
              loading={busy === `cancel:${request.id}`}
              onClick={() => handlers.onCancel?.(request)}
            >
              Cancel
            </Button>
          )}
      </div>
      {(role === "driver" || request.driverId) && profileOpen && (
        <ProfileDetailsDialog
          uid={role === "driver" ? request.passengerId : request.driverId!}
          label={`View ${role === "driver" ? "Passenger" : "Rider"} Details`}
          onClose={() => setProfileOpen(false)}
        />
      )}
    </li>
  );
}
