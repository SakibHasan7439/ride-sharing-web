"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  MessagesSquare,
  Send,
  UserRound,
  X,
} from "lucide-react";
import { ProfileDetailsDialog } from "@/components/rides/ProfileDetailsDialog";
import { RequestStatusBadge } from "@/components/rides/StatusBadge";
import { RouteText } from "@/components/rides/RouteText";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatMoney, formatRelative } from "@/lib/format";
import type {
  DriverRequestResponse,
  RideRequest,
  UserRole,
} from "@/types/ride";

type Handlers = {
  onAccept?: (request: RideRequest) => void;
  onDecline?: (request: RideRequest) => void;
  onInterest?: (request: RideRequest, interested: boolean) => void;
  onSelectDriver?: (request: RideRequest, driverUid: string) => void;
  onConfirm?: (request: RideRequest) => void;
  onCancel?: (request: RideRequest) => void;
};

type InterestedRider = [string, DriverRequestResponse];

/** One ride request with role and status-specific actions. */
export function RideRequestItem({
  request,
  role,
  viewerId,
  busy,
  now,
  ...handlers
}: {
  request: RideRequest;
  role: UserRole;
  viewerId: string;
  busy: string | null;
  now: number;
} & Handlers) {
  const [detailsUid, setDetailsUid] = useState<string | null>(null);
  const [ridersExpanded, setRidersExpanded] = useState(false);
  const disabled = Boolean(busy);
  const ownResponse = request.driverResponses?.[viewerId];
  const selectedResponse = request.selectedDriverId
    ? request.driverResponses?.[request.selectedDriverId]
    : undefined;
  const interestedRiders = Object.entries(request.driverResponses ?? {}).filter(
    ([, response]) =>
      response.status === "interested" ||
      response.status === "awaiting_confirmation" ||
      response.status === "accepted",
  ) as InterestedRider[];
  const selected = Boolean(request.selectedDriverId);
  const active =
    request.status === "open" ||
    request.status === "accepted_by_driver" ||
    request.status === "confirmed";
  const counterpart =
    role === "driver"
      ? request.passengerName
      : request.driverName || selectedResponse?.fullName || "No driver yet";
  const ridersListId = `interested-riders-${request.id}`;
  const interestedKey = `interest:${request.id}:yes`;
  const notInterestedKey = `interest:${request.id}:no`;
  const canShowInterestedRiders =
    role === "passenger" &&
    (request.status === "open" || request.status === "accepted_by_driver");

  function showStatus() {
    if (role === "passenger" && request.status === "open" && selected) {
      return (
        <Badge tone="info" dot>
          Awaiting rider response
        </Badge>
      );
    }
    if (role === "driver" && request.status === "open" && selected) {
      return request.selectedDriverId === viewerId ? (
        <Badge tone="info" dot>
          Selected · respond now
        </Badge>
      ) : (
        <Badge tone="neutral" dot>
          Passenger selected another rider
        </Badge>
      );
    }
    if (
      role === "driver" &&
      request.status === "open" &&
      ownResponse?.status === "declined"
    ) {
      return (
        <Badge tone="neutral" dot>
          You declined
        </Badge>
      );
    }
    return <RequestStatusBadge status={request.status} role={role} />;
  }

  return (
    <li className="px-5 py-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
          {showStatus()}

          {role === "driver" && (
            <span className="group relative inline-flex">
              <Button
                size="icon-sm"
                variant="secondary"
                aria-label="View Passenger Details"
                onClick={() => setDetailsUid(request.passengerId)}
              >
                <UserRound aria-hidden="true" />
              </Button>
              <span
                role="tooltip"
                className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md border border-line bg-surface-3 px-2.5 py-1.5 text-xs text-fg opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
              >
                View Passenger Details
              </span>
            </span>
          )}

          {role === "driver" &&
            request.status === "open" &&
            !selected &&
            handlers.onInterest &&
            ownResponse?.status !== "declined" &&
            ownResponse?.status !== "accepted" &&
            (ownResponse?.status === "interested" ? (
              <>
                <Badge tone="accent">Interested</Badge>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={disabled}
                  loading={busy === notInterestedKey}
                  onClick={() => handlers.onInterest?.(request, false)}
                >
                  <X /> Not Interested
                </Button>
              </>
            ) : ownResponse?.status === "not_interested" ? (
              <>
                <Badge tone="neutral">Not interested</Badge>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={disabled}
                  loading={busy === interestedKey}
                  onClick={() => handlers.onInterest?.(request, true)}
                >
                  <Check /> Interested
                </Button>
              </>
            ) : (
              <>
                <Button
                  size="sm"
                  variant="primary"
                  disabled={disabled}
                  loading={busy === interestedKey}
                  onClick={() => handlers.onInterest?.(request, true)}
                >
                  <Check /> Interested
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={disabled}
                  loading={busy === notInterestedKey}
                  onClick={() => handlers.onInterest?.(request, false)}
                >
                  <X /> Not Interested
                </Button>
              </>
            ))}

          {role === "driver" &&
            request.status === "open" &&
            request.selectedDriverId === viewerId && (
              <>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-fg-subtle hover:text-danger"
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
            request.driverId &&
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

          {canShowInterestedRiders && (
            <Button
              size="sm"
              variant="secondary"
              aria-expanded={ridersExpanded}
              aria-controls={ridersListId}
              onClick={() => setRidersExpanded((expanded) => !expanded)}
            >
              {ridersExpanded ? <ChevronUp /> : <ChevronDown />}
              Interested Riders ({interestedRiders.length})
            </Button>
          )}
        </div>
      </div>

      {canShowInterestedRiders && ridersExpanded && (
        <section
          id={ridersListId}
          aria-label="Interested riders"
          className="mt-4 border-t border-line pt-4"
        >
          {interestedRiders.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line-strong px-4 py-5 text-center text-sm text-fg-muted">
              No riders are interested yet. Interested riders will appear here.
            </p>
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
              {interestedRiders.map(([driverUid, response]) => {
                const isSelected = request.selectedDriverId === driverUid;
                const isAccepted = response.status === "accepted";
                return (
                  <li
                    key={driverUid}
                    className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <UserRound className="size-4 shrink-0 text-fg-subtle" />
                      <span className="min-w-0 truncate text-sm font-medium">
                        {response.fullName}
                      </span>
                      {isSelected && request.status === "open" && (
                        <Badge tone="info">Selected · awaiting response</Badge>
                      )}
                      {isAccepted && (
                        <Badge tone="success">Accepted · confirm ride</Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setDetailsUid(driverUid)}
                      >
                        <UserRound /> Rider Details
                      </Button>
                      <Button
                        size="sm"
                        variant="primary"
                        disabled={disabled || selected || isAccepted}
                        loading={busy === `select:${request.id}:${driverUid}`}
                        onClick={() =>
                          handlers.onSelectDriver?.(request, driverUid)
                        }
                      >
                        {isSelected || isAccepted ? <Check /> : <Send />}
                        Send Confirmation
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {detailsUid && (
        <ProfileDetailsDialog
          uid={detailsUid}
          label={role === "driver" ? "View Passenger Details" : "Rider Details"}
          onClose={() => setDetailsUid(null)}
        />
      )}
    </li>
  );
}
