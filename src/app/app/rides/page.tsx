"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CarFront, History, Inbox } from "lucide-react";
import { RideRequestItem } from "@/components/rides/RideRequestItem";
import { isRequestActive } from "@/components/rides/StatusBadge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useConfirm } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Tabs } from "@/components/ui/tabs";
import { useAction } from "@/hooks/useAction";
import { useSession } from "@/providers/SessionProvider";
import type { RideRequest } from "@/types/ride";

type View = "active" | "history";

export default function RidesPage() {
  const {
    profile,
    requests,
    acceptRequest,
    rejectRequest,
    confirmRequest,
    cancelRequest,
  } = useSession();
  const confirm = useConfirm();
  const { busy, run } = useAction();
  const [view, setView] = useState<View>("active");
  const [now] = useState(() => Date.now());
  const driver = profile?.role === "driver";

  const { active, history } = useMemo(() => {
    if (!profile)
      return { active: [] as RideRequest[], history: [] as RideRequest[] };
    // Drivers see their own assignments plus every open request they could accept.
    const mine = requests
      .filter((request) =>
        driver
          ? request.driverId === profile.uid || request.status === "open"
          : request.passengerId === profile.uid,
      )
      .sort((a, b) => b.createdAt - a.createdAt);
    return {
      active: mine.filter((request) => isRequestActive(request.status)),
      history: mine.filter((request) => !isRequestActive(request.status)),
    };
  }, [profile, requests, driver]);

  const rows = view === "active" ? active : history;

  async function decline(request: RideRequest) {
    const ok = await confirm({
      title: "Decline this ride request?",
      description: `${request.passengerName}’s request will be closed for all drivers, and they’ll need to post a new one.`,
      confirmLabel: "Decline request",
      tone: "danger",
    });
    if (ok)
      await run(`decline:${request.id}`, () => rejectRequest(request.id), {
        success: "Request declined",
      });
  }

  async function cancel(request: RideRequest) {
    const ok = await confirm({
      title: "Cancel this ride?",
      description:
        request.status === "confirmed"
          ? "This ride is confirmed. Cancelling closes it for both of you; let the other person know in chat first."
          : "The request will be closed. You can post a new one anytime.",
      confirmLabel: "Cancel ride",
      cancelLabel: "Keep ride",
      tone: "danger",
    });
    if (ok)
      await run(`cancel:${request.id}`, () => cancelRequest(request.id), {
        success: "Ride cancelled",
      });
  }

  if (!profile) return null;

  return (
    <>
      <PageHeader
        title="Ride requests"
        description={
          driver
            ? "Open requests from passengers, and the rides you’ve accepted."
            : "Your one-off ride requests, from posting through confirmation."
        }
        actions={
          !driver && (
            <Link
              href="/app#request-ride"
              className={buttonVariants({ variant: "primary" })}
            >
              <CarFront /> Request a ride
            </Link>
          )
        }
      />

      <Tabs
        idPrefix="rides"
        label="Filter ride requests"
        value={view}
        onChange={setView}
        options={[
          { value: "active", label: "Active", count: active.length },
          { value: "history", label: "History", count: history.length },
        ]}
        className="mb-4"
      />

      <Card
        id="rides-panel"
        role="tabpanel"
        aria-labelledby={`rides-tab-${view}`}
      >
        {rows.length === 0 ? (
          view === "active" ? (
            <EmptyState
              icon={<Inbox />}
              title={driver ? "No open requests right now" : "No active rides"}
              description={
                driver
                  ? "Passenger requests show up here the moment they’re posted."
                  : "Post a ride request from your dashboard and track it here."
              }
              action={
                !driver && (
                  <Link
                    href="/app#request-ride"
                    className={buttonVariants({
                      variant: "primary",
                      size: "sm",
                    })}
                  >
                    Request a ride
                  </Link>
                )
              }
            />
          ) : (
            <EmptyState
              icon={<History />}
              title="No past rides yet"
              description="Completed, declined and cancelled requests will be listed here."
            />
          )
        ) : (
          <ul className="divide-y divide-line">
            {rows.map((request) => (
              <RideRequestItem
                key={request.id}
                request={request}
                role={profile.role}
                busy={busy}
                now={now}
                onAccept={
                  driver
                    ? (item) =>
                        void run(
                          `accept:${item.id}`,
                          () => acceptRequest(item.id),
                          {
                            success: "Ride accepted",
                            successDetail:
                              "Chat opens once the passenger confirms.",
                          },
                        )
                    : undefined
                }
                onDecline={driver ? (item) => void decline(item) : undefined}
                onConfirm={
                  !driver
                    ? (item) =>
                        void run(
                          `confirm:${item.id}`,
                          () => confirmRequest(item.id),
                          {
                            success: "Ride confirmed",
                            successDetail: "Chat with your driver is now open.",
                          },
                        )
                    : undefined
                }
                onCancel={(item) => void cancel(item)}
              />
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
