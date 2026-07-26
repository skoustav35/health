'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const BOTTOM_THRESHOLD_PX = 96;

interface StickOptions {
  /** Number of messages in the transcript — drives the "new messages" badge. */
  messageCount: number;
  /** Any value that changes as content grows (e.g. streamed token count). */
  contentKey: unknown;
}

/**
 * Chat-grade scroll anchoring.
 *
 * Keeps the viewport pinned to the newest content while the user is at the
 * bottom, but instantly yields control the moment they scroll up to read
 * earlier context — so streaming tokens never yank the page away from them.
 */
export function useStickToBottom<T extends HTMLElement>({ messageCount, contentKey }: StickOptions) {
  const scrollRef = useRef<T>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const pinnedRef = useRef(true);
  const seenCountRef = useRef(messageCount);

  const [isPinned, setIsPinned] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    const el = scrollRef.current;
    if (!el) return;
    pinnedRef.current = true;
    setIsPinned(true);
    setUnreadCount(0);
    el.scrollTo({ top: el.scrollHeight, behavior });
  }, []);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nowPinned = distanceFromBottom <= BOTTOM_THRESHOLD_PX;
    if (nowPinned !== pinnedRef.current) {
      pinnedRef.current = nowPinned;
      setIsPinned(nowPinned);
    }
    if (nowPinned && unreadCount !== 0) setUnreadCount(0);
  }, [unreadCount]);

  // Follow content growth (new messages *and* streamed tokens) while pinned.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !pinnedRef.current) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [contentKey, messageCount]);

  // Count only *whole new messages* as unread — never individual tokens.
  useEffect(() => {
    if (messageCount === seenCountRef.current) return;
    const delta = messageCount - seenCountRef.current;
    seenCountRef.current = messageCount;
    if (pinnedRef.current || delta <= 0) return;
    setUnreadCount((c) => c + delta);
  }, [messageCount]);

  // Catch height changes we can't see in React state (images decoding,
  // markdown reflow when a stream finalises, textarea growth).
  useEffect(() => {
    const el = scrollRef.current;
    const content = contentRef.current;
    if (!el || !content || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      if (pinnedRef.current) el.scrollTop = el.scrollHeight;
    });
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  return { scrollRef, contentRef, isPinned, unreadCount, scrollToBottom, handleScroll };
}
