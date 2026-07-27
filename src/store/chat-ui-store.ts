'use client';

import { create } from 'zustand';
import { PendingAttachment } from '@/lib/chat-attachment';

/**
 * Presentation-only state for the Clinical Chat workspace.
 *
 * Deliberately kept separate from `chat-store` (which owns the conversation and
 * session lifecycle) so that UI concerns — composer draft, staged attachment,
 * one-shot prompt requests from the empty state — never touch AI pipeline state.
 */
interface ChatUIState {
  /** Persisted composer text so switching tabs never loses a half-typed question. */
  draft: string;
  /** Image staged for the next message. */
  attachment: PendingAttachment | null;
  /** A prompt requested from outside the composer (starter cards / suggestion chips). */
  pendingPrompt: string | null;
  /** True while a file is dragged anywhere over the chat shell. */
  isDragging: boolean;
  /**
   * Opt-in immersive mode for the chat tab: collapses the dashboard header and
   * tab nav so the transcript runs full-bleed. Presentation only — defaults to
   * off and never affects the conversation, session or credit state.
   */
  focusMode: boolean;

  setDraft: (draft: string) => void;
  setAttachment: (attachment: PendingAttachment | null) => void;
  requestPrompt: (prompt: string) => void;
  clearPendingPrompt: () => void;
  setDragging: (dragging: boolean) => void;
  setFocusMode: (focusMode: boolean) => void;
  resetComposer: () => void;
}

export const useChatUIStore = create<ChatUIState>((set) => ({
  draft: '',
  attachment: null,
  pendingPrompt: null,
  isDragging: false,
  focusMode: false,

  setDraft: (draft) => set({ draft }),
  setAttachment: (attachment) => set({ attachment }),
  requestPrompt: (prompt) => set({ pendingPrompt: prompt }),
  clearPendingPrompt: () => set({ pendingPrompt: null }),
  setDragging: (isDragging) => set({ isDragging }),
  setFocusMode: (focusMode) => set({ focusMode }),
  resetComposer: () => set({ draft: '', attachment: null, pendingPrompt: null, isDragging: false }),
}));
