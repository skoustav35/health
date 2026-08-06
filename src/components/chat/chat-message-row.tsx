'use client';

import { memo, useCallback, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChatMessage } from '@/types';
import { MarkdownRenderer } from './markdown-renderer';
import { EvidenceDrawer } from './evidence-drawer';
import { chatTurnVariant, chatMetaVariant } from '@/lib/animations';
import { useThrottledValue } from '@/hooks/use-throttled-value';
import {
  IconCopy,
  IconCheck,
  IconRefresh,
  IconStethoscope,
  IconImage,
  IconMarkdown,
  IconThumbUp,
  IconThumbDown,
} from './chat-icons';

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/* ------------------------------------------------------------------ *
 * Meta-row primitives
 * ------------------------------------------------------------------ */

function MetaButton({
  onClick,
  label,
  active,
  activeClass = '',
  children,
}: {
  onClick: () => void;
  label: string;
  active?: boolean;
  activeClass?: string;
  children: React.ReactNode;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={`chat-meta-btn ${active ? `is-active ${activeClass}` : ''}`}
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.88 }}
      transition={{ type: 'spring', stiffness: 520, damping: 24 }}
    >
      {children}
    </motion.button>
  );
}

function CopyAction({
  text,
  label,
  icon,
}: {
  text: string;
  label: string;
  icon: React.ReactNode;
}) {
  const [copied, setCopied] = useState(false);

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable — silently ignore */
    }
  }, [text]);

  return (
    <MetaButton onClick={copy} label={copied ? 'Copied' : label}>
      <AnimatePresence mode="wait" initial={false}>
        {copied ? (
          <motion.span
            key="done"
            className="flex text-emerald-400"
            initial={{ scale: 0, rotate: -60, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 18 }}
          >
            <IconCheck size={13} strokeWidth={2.4} />
          </motion.span>
        ) : (
          <motion.span
            key="idle"
            className="flex"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.6, opacity: 0 }}
            transition={{ duration: 0.12 }}
          >
            {icon}
          </motion.span>
        )}
      </AnimatePresence>
    </MetaButton>
  );
}

/**
 * Streamed assistant body.
 *
 * Markdown is rendered from the *first* token (no plain-text → markdown swap at
 * the end, which used to pop the layout). The parse runs against a value
 * throttled to ~70ms so a long answer doesn't re-parse on every token; the
 * caret is a CSS pseudo-element on the last block, so it keeps blinking at
 * 60fps and always sits at the end of the text instead of on its own line.
 */
function StreamingBody({ content }: { content: string }) {
  const settled = useThrottledValue(content, 70);
  // Never render ahead of the real stream (throttle can hold a longer previous
  // value only if content shrank, which it never does — belt and braces).
  const safe = settled.length > content.length ? content : settled;

  return (
    <div className="chat-streaming chat-token-in">
      <MarkdownRenderer content={safe} />
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Row
 * ------------------------------------------------------------------ */

interface ChatMessageRowProps {
  message: ChatMessage;
  /** True while this specific message is receiving streamed tokens. */
  isStreaming: boolean;
  /** True when the previous message came from the same author (tightens spacing). */
  isGrouped: boolean;
  onPreviewImage: (src: string, alt: string) => void;
  onRetry?: () => void;
}

export const ChatMessageRow = memo(function ChatMessageRow({
  message,
  isStreaming,
  isGrouped,
  onPreviewImage,
  onRetry,
}: ChatMessageRowProps) {
  // Local-only reaction state: deliberately never leaves the component — no
  // network call, no store write, no credit cost.
  const [feedback, setFeedback] = useState<'up' | 'down' | null>(null);

  const isUser = message.role === 'user';
  const hasBody = message.content.trim().length > 0;
  const showMeta = hasBody && !isStreaming;
  const attachments = message.attachments ?? [];

  return (
    <motion.div
      className={`group/row relative ${isGrouped ? 'chat-msg-grouped mt-2' : 'mt-6'} first:mt-0`}
      custom={isUser}
      variants={chatTurnVariant}
      initial="initial"
      animate="animate"
      exit="exit"
      layout="position"
    >
      {isUser ? (
        /* ---------------- User turn — tightened gradient bubble ---------------- */
        <div className="flex flex-col items-end">
          <div className="chat-bubble-user">
            {attachments.length > 0 && (
              <div className="mb-2.5 flex flex-wrap justify-end gap-2">
                {attachments.map((att, i) => (
                  <motion.button
                    key={`${att.fileName}-${i}`}
                    type="button"
                    onClick={() =>
                      att.thumbnailBase64 && onPreviewImage(att.thumbnailBase64, att.fileName)
                    }
                    className="relative h-20 w-20 min-h-0 min-w-0 overflow-hidden rounded-xl border border-white/[0.12] outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
                    initial={{ opacity: 0, scale: 0.85, filter: 'blur(8px)' }}
                    animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.97 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                    aria-label={`View attachment ${att.fileName}`}
                  >
                    {att.thumbnailBase64 ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={att.thumbnailBase64}
                          alt={att.fileName}
                          className="h-full w-full object-cover"
                        />
                        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 transition-opacity group-hover/row:opacity-100" />
                      </>
                    ) : (
                      <span className="flex h-full w-full items-center justify-center bg-white/[0.05] text-white/35">
                        <IconImage size={20} />
                      </span>
                    )}
                  </motion.button>
                ))}
              </div>
            )}
            {hasBody && (
              <p className="whitespace-pre-wrap text-[14px] leading-[1.65] text-white/90 sm:text-[14.5px]">
                {message.content}
              </p>
            )}
          </div>

          {/* Meta row — reserved height, so revealing it never shifts the transcript */}
          <div className="chat-meta-row justify-end">
            {showMeta && (
              <motion.div
                className="flex items-center gap-1"
                variants={chatMetaVariant}
                initial="hidden"
                animate="visible"
              >
                <span className="mr-1 text-[10.5px] tabular-nums text-white/25">
                  {formatTime(message.timestamp)}
                </span>
                <CopyAction text={message.content} label="Copy message" icon={<IconCopy size={13} />} />
                {onRetry && (
                  <MetaButton onClick={onRetry} label="Regenerate this turn">
                    <IconRefresh size={13} />
                  </MetaButton>
                )}
              </motion.div>
            )}
          </div>
        </div>
      ) : (
        /* -------------- Assistant turn — borderless prose column -------------- */
        <div className="chat-turn-ai">
          {!isGrouped && (
            <div className="mb-2 flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full border border-violet-400/25 bg-violet-500/15 text-violet-300">
                <IconStethoscope size={11} />
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-violet-300/70">
                MediScan AI
              </span>
              {isStreaming && (
                <motion.span
                  className="ml-0.5 h-1.5 w-1.5 rounded-full bg-emerald-400"
                  animate={{ opacity: [0.35, 1, 0.35], scale: [0.85, 1.15, 0.85] }}
                  transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}
                  aria-hidden
                />
              )}
            </div>
          )}

          <div className={isStreaming ? 'chat-stream-shimmer' : undefined}>
            {isStreaming ? (
              <StreamingBody content={message.content} />
            ) : (
              <MarkdownRenderer content={message.content} />
            )}
          </div>

          {message.evidenceChecklist && message.evidenceChecklist.length > 0 && (
            <EvidenceDrawer items={message.evidenceChecklist} />
          )}

          <div className="chat-meta-row">
            {showMeta && (
              <motion.div
                className="flex items-center gap-1"
                variants={chatMetaVariant}
                initial="hidden"
                animate="visible"
              >
                <span className="mr-1 text-[10.5px] tabular-nums text-white/25">
                  {formatTime(message.timestamp)}
                </span>
                <CopyAction text={message.content} label="Copy answer" icon={<IconCopy size={13} />} />
                <CopyAction
                  text={message.content}
                  label="Copy as Markdown"
                  icon={<IconMarkdown size={13} />}
                />
                {onRetry && (
                  <MetaButton onClick={onRetry} label="Regenerate this answer">
                    <IconRefresh size={13} />
                  </MetaButton>
                )}

                <span className="mx-0.5 h-3.5 w-px bg-white/[0.08]" aria-hidden />

                <MetaButton
                  onClick={() => setFeedback((f) => (f === 'up' ? null : 'up'))}
                  label="Helpful"
                  active={feedback === 'up'}
                  activeClass="is-up"
                >
                  <motion.span
                    className="flex"
                    animate={feedback === 'up' ? { scale: [1, 1.35, 1], y: [0, -3, 0] } : { scale: 1, y: 0 }}
                    transition={{ type: 'spring', stiffness: 520, damping: 14 }}
                  >
                    <IconThumbUp size={13} />
                  </motion.span>
                </MetaButton>
                <MetaButton
                  onClick={() => setFeedback((f) => (f === 'down' ? null : 'down'))}
                  label="Not helpful"
                  active={feedback === 'down'}
                  activeClass="is-down"
                >
                  <motion.span
                    className="flex"
                    animate={feedback === 'down' ? { scale: [1, 1.35, 1], y: [0, 3, 0] } : { scale: 1, y: 0 }}
                    transition={{ type: 'spring', stiffness: 520, damping: 14 }}
                  >
                    <IconThumbDown size={13} />
                  </motion.span>
                </MetaButton>
              </motion.div>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
});
