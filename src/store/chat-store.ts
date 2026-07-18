'use client';

import { create } from 'zustand';
import { ChatMessage } from '@/types';

interface ChatState {
  activeSessionId: string | null;
  messages: ChatMessage[];
  sessionExpiresAt: number | null;
  isExporting: boolean;
  isPermanent: boolean;
  isLoading: boolean;
  error: string | null;
  isSending: boolean;

  addMessage: (message: ChatMessage) => void;
  setMessages: (messages: ChatMessage[]) => void;
  loadSession: (sessionId: string, messages: ChatMessage[], expiresAt: number, isPermanent: boolean) => void;
  clearSession: () => void;
  setActiveSessionId: (id: string | null) => void;
  setExporting: (exporting: boolean) => void;
  setPermanent: (permanent: boolean) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setIsSending: (isSending: boolean) => void;
}

export const useChatStore = create<ChatState>((set) => ({
  activeSessionId: null,
  messages: [],
  sessionExpiresAt: null,
  isExporting: false,
  isPermanent: false,
  isLoading: false,
  error: null,
  isSending: false,

  addMessage: (message) => set((state) => {
    const newMessages = [...state.messages, message];
    return { messages: newMessages.length > 100 ? newMessages.slice(newMessages.length - 100) : newMessages };
  }),
  setMessages: (messages) => set({ messages }),
  loadSession: (sessionId, messages, expiresAt, isPermanent) => set((state) => {
    const existingIds = new Set(state.messages.map(m => m.id));
    const newMsgs = messages.filter(m => !existingIds.has(m.id));
    return {
      activeSessionId: sessionId,
      messages: newMsgs.length > 0 ? [...state.messages, ...newMsgs] : messages,
      sessionExpiresAt: expiresAt,
      isPermanent,
      error: null,
    };
  }),
  clearSession: () => {
    set({
      activeSessionId: null,
      messages: [],
      sessionExpiresAt: null,
      isExporting: false,
      isPermanent: false,
      isLoading: false,
      error: null,
      isSending: false,
    });
  },
  setActiveSessionId: (id) => set({ activeSessionId: id }),
  setExporting: (exporting) => set({ isExporting: exporting }),
  setPermanent: (permanent) => set({ isPermanent: permanent }),
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),
  setIsSending: (isSending) => set({ isSending }),
}));
