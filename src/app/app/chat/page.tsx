"use client";

import { useState } from "react";
import { MessagesSquare } from "lucide-react";
import { ConversationList } from "@/components/chat/ConversationList";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { useConversations } from "@/hooks/useConversations";

export default function ChatsPage() {
  const { conversations } = useConversations();
  const [now] = useState(() => Date.now());
  return (
    <>
      <PageHeader
        title="Messages"
        description="Chats open after a ride or package seat is confirmed. Unread counts are tracked on this device."
      />
      <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <Card className="overflow-hidden">
          <ConversationList conversations={conversations} now={now} />
        </Card>
        <Card className="hidden min-h-[420px] place-items-center lg:grid">
          <div className="text-center">
            <MessagesSquare
              className="mx-auto size-6 text-fg-subtle"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm text-fg-muted">
              {conversations.length
                ? "Select a conversation to read and reply."
                : "Your conversations will appear here."}
            </p>
          </div>
        </Card>
      </div>
    </>
  );
}
