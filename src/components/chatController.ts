import type React from 'react';
import type { Language } from '../types';
import type { DirectConversation, DirectMessage } from '../directChat/directChatApi';
import type { ChatCopy } from './DirectChatTab';

/** A contact eligible for a new conversation, as prepared by DirectChatTab (de-duplicated per person and project). */
export type ChatCandidate = { key: string; profileId: string; projectId: string; name: string; project: string; context: string };

/**
 * Read/act view of DirectChatTab's own state for the DEV-only V12 presentation. Every field is an
 * existing state value or handler (selection, loading, reading, sending and polling stay in the owner).
 */
export type ChatController = {
  lang: Language;
  copy: ChatCopy;
  authenticated: boolean;
  requireAuth: () => void;
  currentUserId: string | null;
  initialConversationId: string | null;
  conversations: DirectConversation[];
  selectedId: string | null;
  selected: DirectConversation | null;
  select: (conversationId: string) => void;
  messages: DirectMessage[];
  draft: string;
  setDraft: (draft: string) => void;
  submit: (event: React.FormEvent) => void;
  loading: boolean;
  sending: boolean;
  error: string;
  startOpen: boolean;
  openStart: () => void;
  closeStart: () => void;
  startLoading: boolean;
  candidates: ChatCandidate[];
  startConversation: (candidate: ChatCandidate) => void;
  /**
   * Blocking uses the existing backend (POST/DELETE /api/direct-chat/blocks/:profileId); the server
   * refuses messages in both directions while either side has blocked the other. `blockedByMe` is
   * restored on load from GET /api/direct-chat/blocks (the caller's own blocks only; blocks made by
   * the other person are never listed) and updated after each confirmed block/unblock.
   * `deliveryBlocked` is set when the server refused a message with direct_chat_blocked (either side).
   */
  blockedByMe: boolean;
  deliveryBlocked: boolean;
  blockBusy: boolean;
  block: () => void;
  unblock: () => void;
};
