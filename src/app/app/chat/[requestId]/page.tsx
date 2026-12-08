"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { ArrowLeft, Lock, MessagesSquare, SendHorizontal } from "lucide-react";
import { ConversationList } from "@/components/chat/ConversationList";
import { Avatar } from "@/components/ui/avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { useConversations } from "@/hooks/useConversations";
import { markThreadSeen } from "@/lib/chat/readState";
import { formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useSession } from "@/providers/SessionProvider";

const MAX_LENGTH = 2000;

function dayLabel(timestamp: number, today: number) {
  const day = new Date(timestamp);
  day.setHours(0, 0, 0, 0);
  const diff = Math.round((today - day.getTime()) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return day.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export default function ChatThreadPage() {
  const { requestId } = useParams<{ requestId: string }>();
  const {
    profile,
    requests,
    seatRequests,
    messagesFor,
    sendMessage,
    getPublicProfile,
  } = useSession();
  const { conversations } = useConversations();
  const toast = useToast();
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [now] = useState(() => Date.now());
  const [today] = useState(() => {
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    return day.getTime();
  });
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const allMessages = useMemo(
    () => messagesFor(requestId),
    [messagesFor, requestId],
  );
  const request = requests.find((item) => item.id === requestId);
  const seat = seatRequests.find((item) => item.id === requestId);
  const uid = profile?.uid;
  // UI-level membership check only; the RTDB rules are the real authorization boundary.
  const participant = Boolean(
    uid &&
    (request
      ? request.passengerId === uid || request.driverId === uid
      : seat
        ? seat.passengerId === uid || seat.riderId === uid
        : false),
  );
  const open =
    participant &&
    (request?.status === "confirmed" || seat?.status === "confirmed");
  const messages = participant ? allMessages : [];
  const driver = profile?.role === "driver";
  const peerName = driver
    ? seat?.passengerName || request?.passengerName
    : seat?.riderName || request?.driverName || "Driver";
  const peerId = driver
    ? seat?.passengerId || request?.passengerId
    : seat?.riderId || request?.driverId;
  const peer = peerId ? getPublicProfile(peerId) : null;
  const route = seat
    ? `${seat.fromLabel} → ${seat.toLabel}`
    : request
      ? `${request.pickup.name} → ${request.dropoff.name}`
      : "";
  const latestAt = messages.length
    ? messages[messages.length - 1].createdAt
    : 0;

  useEffect(() => {
    listRef.current?.scrollTo({
      top: listRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages.length]);

  useEffect(() => {
    if (profile?.uid && latestAt)
      markThreadSeen(profile.uid, requestId, latestAt);
  }, [profile?.uid, requestId, latestAt]);

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 140)}px`;
  }, [draft]);

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    const text = draft.trim();
    if (!text || !open || sending) return;
    setSending(true);
    try {
      await sendMessage(requestId, text);
      setDraft("");
      inputRef.current?.focus();
    } catch (cause) {
      toast({
        tone: "error",
        title: "Message not sent",
        description:
          cause instanceof Error
            ? cause.message
            : "Check your connection and try again.",
      });
    } finally {
      setSending(false);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      void submit();
    }
  }

  let thread: React.ReactNode;
  if ((!request && !seat) || !participant) {
    thread = (
      <EmptyState
        icon={<MessagesSquare />}
        title="Conversation not found"
        description="It may belong to a ride that was removed."
        action={
          <Link href="/app/chat" className={buttonVariants({ size: "sm" })}>
            Back to messages
          </Link>
        }
      />
    );
  } else if (!open && messages.length === 0) {
    thread = (
      <EmptyState
        icon={<Lock />}
        title="Chat isn’t open yet"
        description="Chat opens after the passenger confirms this ride or package seat."
        action={
          <Link href="/app/chat" className={buttonVariants({ size: "sm" })}>
            Back to messages
          </Link>
        }
      />
    );
  } else {
    thread = (
      <div className="flex h-full min-h-0 flex-col">
        <header className="flex items-center gap-3 border-b border-line px-4 py-3">
          <Link
            href="/app/chat"
            className="grid size-8 place-items-center rounded-lg text-fg-muted hover:bg-surface-2 hover:text-fg lg:hidden"
            aria-label="Back to messages"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <Avatar name={peerName || "Ride"} />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-semibold">
              {peerName || "Ride chat"}
            </h1>
            <p className="truncate text-xs text-fg-muted">
              {seat ? "Package" : "Ride"} · {route}
            </p>
          </div>
          {peer && (
            <Link
              href={`/app/profile/${peer.id}`}
              className={buttonVariants({ size: "sm", variant: "ghost" })}
            >
              Profile
            </Link>
          )}
        </header>

        <div
          ref={listRef}
          className="flex-1 overflow-y-auto px-4 py-5"
          role="log"
          aria-label={`Messages with ${peerName}`}
          aria-live="polite"
        >
          {messages.length === 0 ? (
            <EmptyState
              compact
              icon={<MessagesSquare />}
              title="Say hello"
              description={`You’re confirmed with ${peerName}. Use this chat to agree on the pickup point and time.`}
            />
          ) : (
            <ol className="flex flex-col gap-1.5">
              {messages.map((message, index) => {
                const mine = message.senderRole === profile?.role;
                const previous = messages[index - 1];
                const newDay =
                  !previous ||
                  dayLabel(previous.createdAt, today) !==
                    dayLabel(message.createdAt, today);
                const grouped =
                  previous &&
                  !newDay &&
                  previous.senderRole === message.senderRole &&
                  message.createdAt - previous.createdAt < 5 * 60000;
                return (
                  <Fragment key={message.id}>
                    {newDay && (
                      <li
                        className="my-3 text-center text-[11px] font-medium text-fg-subtle"
                        aria-hidden="true"
                      >
                        {dayLabel(message.createdAt, today)}
                      </li>
                    )}
                    <li
                      className={cn(
                        "flex max-w-[85%] flex-col sm:max-w-[70%]",
                        mine ? "items-end self-end" : "items-start self-start",
                        !grouped && index > 0 && "mt-2",
                      )}
                    >
                      <p
                        className={cn(
                          "rounded-2xl px-3.5 py-2 text-sm leading-relaxed break-words whitespace-pre-wrap",
                          mine
                            ? "rounded-br-md bg-accent/15 text-fg"
                            : "rounded-bl-md bg-surface-3 text-fg",
                        )}
                      >
                        <span className="sr-only">
                          {mine ? "You" : message.senderName}:{" "}
                        </span>
                        {message.text}
                      </p>
                      {!grouped || index === messages.length - 1 ? (
                        <time
                          className="mt-1 px-1 text-[11px] text-fg-subtle"
                          dateTime={new Date(message.createdAt).toISOString()}
                        >
                          {formatTime(message.createdAt)}
                        </time>
                      ) : null}
                    </li>
                  </Fragment>
                );
              })}
            </ol>
          )}
        </div>

        {open ? (
          <form onSubmit={submit} className="border-t border-line p-3">
            <div className="flex items-end gap-2 rounded-xl border border-line-strong bg-surface-3 p-1.5 pl-3 focus-within:border-accent/70 focus-within:ring-3 focus-within:ring-accent/15">
              <label htmlFor="chat-input" className="sr-only">
                Message {peerName}
              </label>
              <textarea
                id="chat-input"
                ref={inputRef}
                rows={1}
                maxLength={MAX_LENGTH}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={onKeyDown}
                placeholder={`Message ${peerName}…`}
                className="max-h-36 min-h-8 flex-1 resize-none bg-transparent py-1.5 text-sm leading-5 text-fg outline-none placeholder:text-fg-subtle"
              />
              <Button
                type="submit"
                variant="primary"
                size="icon-sm"
                disabled={!draft.trim()}
                loading={sending}
                aria-label="Send message"
              >
                {!sending && <SendHorizontal />}
              </Button>
            </div>
            <p className="mt-1.5 flex justify-between px-1 text-[11px] text-fg-subtle">
              <span className="hidden sm:inline">
                Enter to send · Shift + Enter for a new line
              </span>
              {draft.length > MAX_LENGTH - 200 && (
                <span className="tabular">
                  {MAX_LENGTH - draft.length} left
                </span>
              )}
            </p>
          </form>
        ) : (
          <p className="flex items-center gap-2 border-t border-line px-4 py-3 text-xs text-fg-muted">
            <Lock className="size-3.5" aria-hidden="true" /> This trip is no
            longer confirmed, so the chat is read-only.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
      <Card className="hidden max-h-[calc(100dvh-5rem)] overflow-y-auto lg:block">
        <div className="border-b border-line px-4 py-3">
          <Link
            href="/app/chat"
            className="text-sm font-semibold hover:text-accent"
          >
            Messages
          </Link>
        </div>
        <ConversationList
          conversations={conversations}
          activeId={requestId}
          now={now}
        />
      </Card>
      <Card className="h-[calc(100dvh-7.5rem)] min-h-[420px] overflow-hidden lg:h-[calc(100dvh-5rem)]">
        {thread}
      </Card>
    </div>
  );
}
