"use client";

import Link from "next/link";
import { MessagesSquare } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import type { Conversation } from "@/hooks/useConversations";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";

export function ConversationList({
  conversations,
  activeId,
  now,
}: {
  conversations: Conversation[];
  activeId?: string;
  now: number;
}) {
  if (conversations.length === 0) {
    return (
      <EmptyState
        icon={<MessagesSquare />}
        title="No conversations yet"
        description="A chat opens once a ride or package seat is confirmed by both sides."
      />
    );
  }
  return (
    <ul className="divide-y divide-line">
      {conversations.map((item) => {
        const active = item.id === activeId;
        return (
          <li key={`${item.kind}-${item.id}`}>
            <Link
              href={`/app/chat/${item.id}`}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex gap-3 px-4 py-3.5 transition-colors",
                active ? "bg-surface-3" : "hover:bg-surface-2",
              )}
            >
              <Avatar name={item.peerName} />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span
                    className={cn(
                      "truncate text-sm",
                      item.unread
                        ? "font-semibold text-fg"
                        : "font-medium text-fg",
                    )}
                  >
                    {item.peerName}
                  </span>
                  <time
                    className="shrink-0 text-[11px] text-fg-subtle"
                    dateTime={new Date(item.lastAt).toISOString()}
                  >
                    {formatRelative(item.lastAt, now)}
                  </time>
                </span>
                <span className="block truncate text-xs text-fg-subtle">
                  {item.kind === "package" ? "Package" : "Ride"} · {item.from} →{" "}
                  {item.to}
                </span>
                <span className="mt-0.5 flex items-center gap-2">
                  <span
                    className={cn(
                      "truncate text-[13px]",
                      item.unread ? "text-fg" : "text-fg-muted",
                    )}
                  >
                    {item.lastFromMe && "You: "}
                    {item.lastText}
                  </span>
                  {item.unread > 0 && (
                    <span
                      className="ml-auto grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-accent px-1.5 text-[11px] font-semibold text-accent-fg"
                      aria-label={`${item.unread} unread`}
                    >
                      {item.unread}
                    </span>
                  )}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
