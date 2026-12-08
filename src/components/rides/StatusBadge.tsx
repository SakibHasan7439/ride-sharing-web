import { Badge, type BadgeTone } from "@/components/ui/badge";
import type { PackageStatus, RideRequestStatus, UserRole } from "@/types/ride";

const requestStatus: Record<
  RideRequestStatus,
  { tone: BadgeTone; passenger: string; driver: string }
> = {
  open: {
    tone: "warning",
    passenger: "Waiting for driver",
    driver: "Awaiting response",
  },
  accepted_by_driver: {
    tone: "info",
    passenger: "Accepted · confirm now",
    driver: "Awaiting passenger",
  },
  confirmed: { tone: "success", passenger: "Confirmed", driver: "Confirmed" },
  rejected: { tone: "neutral", passenger: "Declined", driver: "Declined" },
  cancelled: { tone: "neutral", passenger: "Cancelled", driver: "Cancelled" },
};

/** Ride request or package seat-request status, worded for the viewer's role. */
export function RequestStatusBadge({
  status,
  role,
}: {
  status: RideRequestStatus;
  role?: UserRole | null;
}) {
  const meta = requestStatus[status] ?? requestStatus.open;
  return (
    <Badge tone={meta.tone} dot>
      {role === "driver" ? meta.driver : meta.passenger}
    </Badge>
  );
}

const packageStatus: Record<PackageStatus, { tone: BadgeTone; label: string }> =
  {
    live: { tone: "success", label: "Live" },
    paused: { tone: "warning", label: "Paused" },
    ended: { tone: "neutral", label: "Ended" },
    draft: { tone: "neutral", label: "Draft" },
  };

export function PackageStatusBadge({
  status,
  expired = false,
}: {
  status: PackageStatus;
  expired?: boolean;
}) {
  const meta =
    expired && status === "live"
      ? packageStatus.ended
      : (packageStatus[status] ?? packageStatus.draft);
  return (
    <Badge tone={meta.tone} dot>
      {meta.label}
    </Badge>
  );
}

export function isRequestActive(status: RideRequestStatus) {
  return (
    status === "open" ||
    status === "accepted_by_driver" ||
    status === "confirmed"
  );
}
