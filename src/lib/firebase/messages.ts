'use client';

import { getRealtimeDatabase } from '@/lib/firebase/client';
import { newMessageId } from '@/lib/firebase/ids';
import { stripUndefined } from '@/lib/firebase/sanitize';
import type { ChatMessage, UserRole } from '@/types/ride';
import { onValue, ref, set, type Unsubscribe } from 'firebase/database';

function messagesRef(requestId: string) {
  return ref(getRealtimeDatabase(), `messages/${requestId}`);
}

function parseMessages(
  requestId: string,
  value: unknown,
): ChatMessage[] {
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value as Record<string, Omit<ChatMessage, 'id'>>)
    .map(([id, message]) => ({
      id,
      requestId: message.requestId ?? requestId,
      senderRole: message.senderRole,
      senderName: message.senderName,
      text: message.text,
      createdAt: message.createdAt,
    }))
    .sort((a, b) => a.createdAt - b.createdAt);
}

export function subscribeMessages(
  requestId: string,
  onChange: (messages: ChatMessage[]) => void,
): Unsubscribe {
  return onValue(messagesRef(requestId), (snap) => {
    onChange(snap.exists() ? parseMessages(requestId, snap.val()) : []);
  });
}

export function subscribeAllMessages(
  onChange: (messages: ChatMessage[]) => void,
): Unsubscribe {
  return onValue(ref(getRealtimeDatabase(), 'messages'), (snap) => {
    if (!snap.exists()) {
      onChange([]);
      return;
    }
    const root = snap.val() as Record<string, Record<string, ChatMessage>>;
    const all: ChatMessage[] = [];
    for (const [requestId, thread] of Object.entries(root)) {
      all.push(...parseMessages(requestId, thread));
    }
    onChange(all.sort((a, b) => a.createdAt - b.createdAt));
  });
}

export async function sendChatMessage(input: {
  requestId: string;
  senderRole: UserRole;
  senderName: string;
  text: string;
}): Promise<ChatMessage> {
  const trimmed = input.text.trim();
  const message: ChatMessage = {
    id: newMessageId(),
    requestId: input.requestId,
    senderRole: input.senderRole,
    senderName: input.senderName,
    text: trimmed,
    createdAt: Date.now(),
  };
  await set(
    ref(getRealtimeDatabase(), `messages/${input.requestId}/${message.id}`),
    stripUndefined({
      requestId: message.requestId,
      senderRole: message.senderRole,
      senderName: message.senderName,
      text: message.text,
      createdAt: message.createdAt,
    }),
  );
  return message;
}

export async function seedChatThread(
  requestId: string,
  messages: ChatMessage[],
): Promise<void> {
  const payload: Record<string, Omit<ChatMessage, 'id'>> = {};
  for (const message of messages) {
    payload[message.id] = {
      requestId: message.requestId,
      senderRole: message.senderRole,
      senderName: message.senderName,
      text: message.text,
      createdAt: message.createdAt,
    };
  }
  await set(messagesRef(requestId), payload);
}
