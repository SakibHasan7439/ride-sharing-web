"use client";

import { useMemo } from "react";
import { useConversations } from "@/hooks/useConversations";
import { useSession } from "@/providers/SessionProvider";

export type AttentionItem = {
  id: string;
  title: string;
  description: string;
  href: string;
  cta: string;
};

/**
 * Items that are waiting on the signed-in user, derived only from live
 * session data. Drives navigation badges and the dashboard "Needs you" list.
 */
export function useAttention() {
  const {
    profile,
    openRequests,
    pendingSeatRequests,
    myActiveRequest,
    myPendingSeatAsk,
  } = useSession();
  const { unreadThreads } = useConversations();

  return useMemo(() => {
    const items: AttentionItem[] = [];
    let rides = 0;
    let packages = 0;

    if (profile?.role === "driver") {
      const asks = pendingSeatRequests.filter((ask) => ask.status === "open");
      packages = asks.length;
      rides = openRequests.length;
      for (const ask of asks.slice(0, 3)) {
        items.push({
          id: ask.id,
          title: `${ask.passengerName} asked to join`,
          description: `${ask.fromLabel} → ${ask.toLabel}`,
          href: `/app/packages/${ask.packageId}`,
          cta: "Review",
        });
      }
    } else if (profile?.role === "passenger") {
      if (myActiveRequest?.status === "accepted_by_driver") {
        rides = 1;
        items.push({
          id: myActiveRequest.id,
          title: `${myActiveRequest.driverName ?? "A driver"} accepted your ride`,
          description: "Confirm to lock it in and open the chat.",
          href: "/app/rides",
          cta: "Confirm",
        });
      }
      if (myPendingSeatAsk?.status === "accepted_by_driver") {
        packages = 1;
        items.push({
          id: myPendingSeatAsk.id,
          title: `${myPendingSeatAsk.riderName} accepted your seat ask`,
          description: `${myPendingSeatAsk.fromLabel} → ${myPendingSeatAsk.toLabel}`,
          href: `/app/packages/${myPendingSeatAsk.packageId}`,
          cta: "Confirm",
        });
      }
    }

    return { items, rides, packages, messages: unreadThreads };
  }, [
    profile?.role,
    openRequests,
    pendingSeatRequests,
    myActiveRequest,
    myPendingSeatAsk,
    unreadThreads,
  ]);
}
