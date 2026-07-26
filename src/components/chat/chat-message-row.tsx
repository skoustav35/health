'use client';

import { memo, useCallback, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChatMessage } from '@/types';
import { MarkdownRenderer } from './markdown-renderer';
import { EvidenceDrawer } from './evidence-drawer';
import { chatRowVariant, messageActionsVariant } from '@/lib/animations';
import { IconCopy, IconCheck, IconRefresh, IconStethoscope, IconImage } from './chat-icons';

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function CopyButton({ text, tone }: { text: string; tone: 'cyan' | 'violet' }) {
  const [copied, setCopied] = useState(false);

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable — silently ignore */
    }
  }, [text]);

  const ring = tone === 'cyan' ? 'focus-visible:ring-cyan-400/60' : 'focus-visible:ring-violet-400/60';

  return (
    <motion.button
      type="button"
      onClick={copy}
      aria-label={copied ? 'Copied' : 'Copy message'}
      title={copied ? 'Copied' : 'Copy message'}
      className={`flex h-7 w-7 min-h-0 min-w-0 items-center justify-center rounded-lg border border-white/[0.08] bg-slate-900/80 text-white/45 backdrop-blur-md outline-none transition-colors hover:border-white/20 hover:text-white/85 focus-visible:ring-2 ${ring}`}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
    >
      <AnimatePresence mode="wait" initial={false}>
        {copied ? (
          <motion.span
            key="done"
            className="text-emerald-400"
            initial={{ scale: 0, rotate: -60, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 18 }}
          >
            <IconCheck size={13} strokeWidth={2.4} />
          </motion.span>
        ) : (
          <motion.span
            key="copy"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.6, opacity: 0 }}
            transition={{ duration: 0.12 }}
          >
            <IconCopy size={13} />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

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
  const [hovered, setHovered] = useState(false);
  const isUser = message.role === 'user';
  const hasBody = message.content.trim().length > 0;

  return (
    <motion.div
      className={`group/row relative flex ${isUser ? 'justify-end' : 'justify-start'} ${
        isGrouped ? 'chat-msg-grouped mt-1.5' : 'mt-4'
      } first:mt-0`}
      custom={isUser}
      variants={chatRowVariant}
      initial="initial"
      animate="animate"
      exit="exit"
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      layout="position"
    >
      <div
        className={`relative flex min-w-0 flex-col ${
          isUser ? 'max-w-[86%] items-end sm:max-w-[76%]' : 'max-w-[94%] items-start sm:max-w-[86%]'
        }`}
      >
        {isUser ? (
          <div className="chat-bubble-user">
            {message.attachments && message.attachments.length > 0 && (
              <div className="mb-3 flex flex-wrap gap-2">
                {message.attachments.map((att, i) => (
                  <motion.button
                    key={`${att.fileName}-${i}`}
                    type="button"
                    onClick={() =>
                      att.thumbnailBase64 && onPreviewImage(att.thumbnailBase64, att.fileName)
                    }
                    className="relative h-20 w-20 min-h-0 min-w-0 overflow-hidden rounded-lg border border-white/[0.12] outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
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
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-white/90">
                {message.content}
              </p>
            )}
            <span className="mt-2 block text-right text-[10px] tabular-nums text-white/30">
              {formatTime(message.timestamp)}
            </span>
          </div>
        ) : (
          <div className="chat-bubble-ai">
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

            {isStreaming ? (
              // While tokens stream we render plain text (markdown would reflow on
              // every chunk); the blinking caret signals live generation.
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-white/85">
                {message.content}
                <motion.span
                  className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[0.18em] rounded-full bg-cyan-300 align-middle"
                  animate={{ opacity: [1, 0.15, 1] }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'easeInOut' }}
                  aria-hidden
                />
              </p>
            ) : (
              <MarkdownRenderer content={message.content} />
            )}

            {message.evidenceChecklist && message.evidenceChecklist.length > 0 && (
              <EvidenceDrawer items={message.evidenceChecklist} />
            )}

            <span className="mt-2 block text-[10px] tabular-nums text-white/30">
              {formatTime(message.timestamp)}
            </span>
          </div>
        )}

        {/* Hover / focus action rail */}
        {hasBody && !isStreaming && (
          <motion.div
            className={`absolute -bottom-2.5 z-10 flex items-center gap-1 ${isUser ? 'right-2' : 'left-2'}`}
            variants={messageActionsVariant}
            initial="hidden"
            animate={hovered ? 'visible' : 'hidden'}
            style={{ pointerEvents: hovered ? 'auto' : 'none' }}
          >
            <CopyButton text={message.content} tone={isUser ? 'cyan' : 'violet'} />
            {isUser && onRetry && (
              <motion.button
                type="button"
                onClick={onRetry}
                aria-label="Resend this message"
                title="Resend this message"
                className="flex h-7 w-7 min-h-0 min-w-0 items-center justify-center rounded-lg border border-white/[0.08] bg-slate-900/80 text-white/45 backdrop-blur-md outline-none transition-colors hover:border-white/20 hover:text-white/85 focus-visible:ring-2 focus-visible:ring-cyan-400/60"
                whileHover={{ scale: 1.1, rotate: -25 }}
                whileTap={{ scale: 0.9 }}
              >
                <IconRefresh size={13} />
              </motion.button>
            )}
          </motion.div>
        )}
      </div>
    </motion.div>
  );
});
