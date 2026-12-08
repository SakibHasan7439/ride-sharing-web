"use client";

import Link from "next/link";
import { Check, X } from "lucide-react";
import { RequestStatusBadge } from "@/components/rides/StatusBadge";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { formatRelative } from "@/lib/format";
import type { SeatRequest } from "@/types/ride";

/** A passenger's ask to join one of the driver's packages. */
export function SeatAskItem({
  ask,
  busy,
  now,
  onAccept,
  onDecline,
  onWithdraw,
  showRoute = true,
}: {
  ask: SeatRequest;
  busy: string | null;
  now: number;
  onAccept: (ask: SeatRequest) => void;
  onDecline: (ask: SeatRequest) => void;
  onWithdraw: (ask: SeatRequest) => void;
  showRoute?: boolean;
}) {
  const disabled = Boolean(busy);
  return (
    <li className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar name={ask.passengerName} size="sm" />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">
            <Link
              href={`/app/profile/${ask.passengerId}`}
              className="hover:underline"
            >
              {ask.passengerName}
            </Link>
          </p>
          <p className="truncate text-xs text-fg-muted">
            {showRoute && (
              <>
                {ask.fromLabel} → {ask.toLabel} ·{" "}
              </>
            )}
            asked {formatRelative(ask.createdAt, now)}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
        <RequestStatusBadge status={ask.status} role="driver" />
        {ask.status === "open" ? (
          <>
            <Button
              size="sm"
              variant="ghost"
              disabled={disabled}
              loading={busy === `decline:${ask.id}`}
              onClick={() => onDecline(ask)}
            >
              <X /> Decline
            </Button>
            <Button
              size="sm"
              variant="primary"
              disabled={disabled}
              loading={busy === `accept:${ask.id}`}
              onClick={() => onAccept(ask)}
            >
              <Check /> Accept
            </Button>
          </>
        ) : ask.status === "accepted_by_driver" ? (
          <Button
            size="sm"
            variant="ghost"
            disabled={disabled}
            loading={busy === `withdraw:${ask.id}`}
            onClick={() => onWithdraw(ask)}
          >
            Withdraw acceptance
          </Button>
        ) : null}
      </div>
    </li>
  );
}
