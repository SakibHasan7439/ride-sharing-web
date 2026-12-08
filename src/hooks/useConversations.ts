"use client";

import { useMemo, useSyncExternalStore } from "react";
import { emptySeen, readSeen, subscribeSeen } from "@/lib/chat/readState";
import { useSession } from "@/providers/SessionProvider";
import type { ChatMessage } from "@/types/ride";

export type Conversation = {
  id: string;
  kind: "package" | "ride";
  peerId?: string;
  peerName: string;
  from: string;
  to: string;
  lastText: string;
  lastAt: number;
  lastFromMe: boolean;
  unread: number;
};

/**
 * Confirmed ride and package conversations for the signed-in user, newest
 * first. Unread counts use device-local read state (see lib/chat/readState).
 */
export function useConversations() {
  const { profile, seatRequests, requests, messages } = useSession();
  const uid = profile?.uid;
  const seen = useSyncExternalStore(
    subscribeSeen,
    () => readSeen(uid),
    emptySeen,
  );

  return useMemo(() => {
    if (!profile)
      return { conversations: [] as Conversation[], unreadThreads: 0 };
    const byThread = new Map<string, ChatMessage[]>();
    for (const message of messages) {
      const list = byThread.get(message.requestId);
      if (list) list.push(message);
      else byThread.set(message.requestId, [message]);
    }

    const build = (
      id: string,
      kind: Conversation["kind"],
      peerName: string,
      peerId: string | undefined,
      from: string,
      to: string,
      createdAt: number,
    ): Conversation => {
      const thread = byThread.get(id) ?? [];
      let latest: ChatMessage | undefined;
      let unread = 0;
      const lastSeen = seen[id] ?? 0;
      for (const message of thread) {
        if (!latest || message.createdAt > latest.createdAt) latest = message;
        if (message.senderRole !== profile.role && message.createdAt > lastSeen)
          unread += 1;
      }
      return {
        id,
        kind,
        peerId,
        peerName,
        from,
        to,
        lastText: latest?.text ?? "Trip confirmed. Say hello.",
        lastAt: latest?.createdAt ?? createdAt,
        lastFromMe: latest ? latest.senderRole === profile.role : false,
        unread,
      };
    };

    const rows: Conversation[] = [];
    const isDriver = profile.role === "driver";
    for (const seat of seatRequests) {
      if (seat.status !== "confirmed") continue;
      if (
        isDriver
          ? seat.riderId !== profile.uid
          : seat.passengerId !== profile.uid
      )
        continue;
      rows.push(
        build(
          seat.id,
          "package",
          isDriver ? seat.passengerName : seat.riderName,
          isDriver ? seat.passengerId : seat.riderId,
          seat.fromLabel,
          seat.toLabel,
          seat.createdAt,
        ),
      );
    }
    for (const request of requests) {
      if (request.status !== "confirmed") continue;
      if (
        request.passengerId !== profile.uid &&
        request.driverId !== profile.uid
      )
        continue;
      rows.push(
        build(
          request.id,
          "ride",
          isDriver ? request.passengerName : request.driverName || "Driver",
          isDriver ? request.passengerId : request.driverId,
          request.pickup.name,
          request.dropoff.name,
          request.createdAt,
        ),
      );
    }
    rows.sort((a, b) => b.lastAt - a.lastAt);
    return {
      conversations: rows,
      unreadThreads: rows.filter((row) => row.unread > 0).length,
    };
  }, [profile, seatRequests, requests, messages, seen]);
}
