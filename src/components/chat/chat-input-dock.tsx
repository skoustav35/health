'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useChatStore } from '@/store/chat-store';
import { useAuthStore } from '@/store/auth-store';
import { useCreditStore } from '@/store/credit-store';
import { ChatActionFlag, CREDIT_COSTS } from '@/types';
import { auth } from '@/lib/firebase';
import { chipHoverVariant, dropzonePulseGlow } from '@/lib/animations';

function generateId(): string {
  return `msg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

const defaultChips = [
  'What are my symptoms suggesting?',
  'Get a strict second opinion on my latest report',
  'Recommend preventive measures',
  'Explain treatment options',
];

const attachmentChips = [
  'Analyze differential diagnoses',
  'List matching ICD-10 codes',
  'Identify anomalies',
];

type PendingAttachment = {
  fileName: string;
  mimeType: string;
  base64: string;
  thumbnailBase64: string;
};

export function ChatInputDock({ setError }: { setError: (err: string | null) => void }) {
  const { user } = useAuthStore();
  const { credits } = useCreditStore();
  const {
    activeSessionId,
    messages,
    sessionExpiresAt,
    addMessage,
    loadSession,
    setMessages,
    setActiveSessionId,
    isSending,
    setIsSending,
  } = useChatStore();

  const [inputValue, setInputValue] = useState('');
  const [attachment, setAttachment] = useState<PendingAttachment | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const chips = attachment ? attachmentChips : defaultChips;

  // Cleanup abort controller on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const processFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Only image files are supported for attachments.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('File size must be under 10 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const base64Full = reader.result as string;
      const base64 = base64Full.split(',')[1] || base64Full;
      setAttachment({
        fileName: file.name,
        mimeType: file.type,
        base64,
        thumbnailBase64: base64Full,
      });
      setError(null);
    };
    reader.readAsDataURL(file);
  }, [setError]);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) processFile(file);
    },
    [processFile],
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) processFile(file);
      e.target.value = '';
    },
    [processFile],
  );

  const removeAttachment = useCallback(() => setAttachment(null), []);

  const sendMessage = useCallback(
    async (overrideText?: string) => {
      const text = (overrideText ?? inputValue).trim();
      if (!text && !attachment) return;
      if (!user) return;

      const actionFlag: ChatActionFlag = 'STANDARD';
      const cost = CREDIT_COSTS[actionFlag] + (attachment ? 1 : 0);

      if (credits < cost) {
        setError(`Insufficient credits. This action requires ${cost} credit(s). Please top up.`);
        return;
      }

      setIsSending(true);
      setError(null);
      setInputValue('');

      const userMessage = {
        id: generateId(),
        role: 'user' as const,
        content: text,
        timestamp: Date.now(),
        attachments: attachment
          ? [{ fileName: attachment.fileName, mimeType: attachment.mimeType, thumbnailBase64: attachment.thumbnailBase64 }]
          : undefined,
      };

      addMessage(userMessage);
      const sentAttachment = attachment;
      setAttachment(null);

      try {
        const token = await auth.currentUser?.getIdToken();
        if (!token) throw new Error('Not authenticated');

        // Create fresh abort controller for this request
        abortControllerRef.current?.abort();
        const controller = new AbortController();
        abortControllerRef.current = controller;

        const body: Record<string, unknown> = {
          message: text,
          sessionId: activeSessionId,
          actionFlag,
        };

        if (sentAttachment) {
          body.attachments = [
            {
              base64: sentAttachment.base64,
              mimeType: sentAttachment.mimeType,
              fileName: sentAttachment.fileName,
            },
          ];
        }

        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(body),
          signal: controller.signal,
        });

        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          setMessages(useChatStore.getState().messages.filter(m => m.id !== userMessage.id));
          setInputValue(text);
          setAttachment(sentAttachment);
          if (response.status === 402) {
            setError(data.message || 'Insufficient credits. Please top up to continue.');
          } else {
            setError(data.message || 'Failed to get AI response.');
          }
          return;
        }

        const newSessionId = response.headers.get('x-session-id');
        const assistantMsgId = response.headers.get('x-assistant-id') || generateId();
        const expiresAt = Number(response.headers.get('x-expires-at')) || sessionExpiresAt;

        if (!activeSessionId && newSessionId) {
          setActiveSessionId(newSessionId);
        }
        if (expiresAt && !sessionExpiresAt) {
          loadSession(
            newSessionId || activeSessionId || '',
            [...messages, userMessage],
            expiresAt,
            false,
          );
        }

        const aiMessage = {
          id: assistantMsgId,
          role: 'assistant' as const,
          content: '',
          timestamp: Date.now(),
        };

        addMessage(aiMessage);

        const reader = response.body?.getReader();
        if (!reader) throw new Error('Failed to read stream');
        const decoder = new TextDecoder();
        let currentText = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          currentText += decoder.decode(value, { stream: true });
          
          useChatStore.setState((state) => ({
            messages: state.messages.map((m) =>
              m.id === assistantMsgId ? { ...m, content: currentText } : m
            ),
          }));
        }
      } catch (err) {
        // Don't show error or rollback state if user navigated away
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setMessages(useChatStore.getState().messages.filter(m => m.id !== userMessage.id));
        setInputValue(text);
        setAttachment(sentAttachment);
        setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
      } finally {
        abortControllerRef.current = null;
        setIsSending(false);
      }
    },
    [
      inputValue, attachment, user, credits, activeSessionId, sessionExpiresAt,
      messages, addMessage, loadSession, setActiveSessionId, setError, setMessages, setIsSending,
    ],
  );

  const sendMessageRef = useRef(sendMessage);
  sendMessageRef.current = sendMessage;

  const handleChipClick = useCallback(
    (chip: string) => {
      setInputValue(chip);
      setTimeout(() => sendMessageRef.current(chip), 150);
    },
    [],
  );

  const toggleRecording = useCallback(() => {
    if (isRecording) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsRecording(false);
      return;
    }
    
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError('Speech Recognition is not supported in this browser.');
      return;
    }
    
    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    recognition.continuous = true;
    recognition.interimResults = true;
    
    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let finalTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        }
      }
      if (finalTranscript) {
        setInputValue((prev) => (prev ? `${prev} ` : '') + finalTranscript.trim());
      }
    };
    
    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      setError(`Speech recognition error: ${event.error}`);
      setIsRecording(false);
    };
    
    recognition.onend = () => {
      setIsRecording(false);
    };
    
    recognition.start();
    setIsRecording(true);
  }, [isRecording, setError]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    },
    [sendMessage],
  );

  return (
    <div className="flex-shrink-0 space-y-3">
      {/* Suggestion Chips */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {chips.map((chip) => (
          <motion.button
            key={chip}
            onClick={() => handleChipClick(chip)}
            disabled={isSending}
            className="flex-shrink-0 rounded-full border border-white/[0.08] bg-white/[0.04] backdrop-blur-sm px-4 py-2 text-xs font-medium text-white/50 transition-all hover:text-white/80 hover:border-white/[0.15] disabled:opacity-40"
            variants={chipHoverVariant}
            initial="initial"
            whileHover="hover"
            whileTap="tap"
          >
            {chip}
          </motion.button>
        ))}
      </div>

      {/* Attachment Preview */}
      <AnimatePresence>
        {attachment && (
          <motion.div
            className="flex items-center gap-3 rounded-xl border border-cyan-500/20 bg-cyan-500/[0.06] px-4 py-2.5"
            initial={{ opacity: 0, height: 0, filter: 'blur(8px)' }}
            animate={{ opacity: 1, height: 'auto', filter: 'blur(0px)' }}
            exit={{ opacity: 0, height: 0, filter: 'blur(8px)' }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
          >
            <motion.div
              className="relative h-12 w-12 rounded-lg overflow-hidden border border-white/[0.1] flex-shrink-0"
              initial={{ opacity: 0, scale: 0.8, filter: 'blur(8px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={attachment.thumbnailBase64}
                alt={attachment.fileName}
                className="h-full w-full object-cover"
              />
            </motion.div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-white/70 truncate">{attachment.fileName}</p>
              <p className="text-[10px] text-cyan-400/60">(+1 Credits Applied)</p>
            </div>
            <motion.button
              onClick={removeAttachment}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.05] text-white/40 text-xs"
              whileHover={{ scale: 1.15, backgroundColor: 'rgba(239,68,68,0.2)', color: 'rgba(239,68,68,0.8)' }}
              whileTap={{ scale: 0.9 }}
            >
              ✕
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input Row */}
      <motion.div
        className="flex items-center gap-3 rounded-3xl border border-white/[0.1] bg-white/[0.04] backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.3)] p-2.5 transition-all focus-within:border-cyan-500/40 focus-within:bg-white/[0.06] focus-within:shadow-[0_0_30px_rgba(34,211,238,0.15)]"
        variants={dropzonePulseGlow}
        animate={isDragOver ? 'active' : 'idle'}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        <motion.button
          onClick={() => fileInputRef.current?.click()}
          className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.05] text-white/40 transition-colors"
          whileHover={{ scale: 1.1, backgroundColor: 'rgba(34,211,238,0.15)', color: 'rgba(34,211,238,0.9)' }}
          whileTap={{ scale: 0.92 }}
          aria-label="Attach image"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
          </svg>
        </motion.button>
        
        <motion.button
          onClick={toggleRecording}
          className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border transition-colors ${
            isRecording 
              ? 'border-red-500/50 bg-red-500/20 text-red-400 shadow-[0_0_15px_rgba(239,68,68,0.3)]' 
              : 'border-white/[0.08] bg-white/[0.05] text-white/40 hover:bg-violet-500/15 hover:border-violet-500/30 hover:text-violet-400'
          }`}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.92 }}
          animate={isRecording ? { scale: [1, 1.05, 1], transition: { repeat: Infinity, duration: 1.5 } } : {}}
          aria-label="Dictate message"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line x1="12" x2="12" y1="19" y2="22" />
          </svg>
        </motion.button>
        
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileSelect}
        />

        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Describe symptoms, ask clinical questions, or drop an image..."
          disabled={isSending}
          className="flex-1 bg-transparent px-3 py-2.5 text-sm text-white placeholder-white/25 outline-none disabled:opacity-50"
        />

        <motion.button
          onClick={() => sendMessage()}
          disabled={isSending || (!inputValue.trim() && !attachment)}
          className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-white shadow-lg transition-all disabled:opacity-30 disabled:cursor-not-allowed"
          whileHover={{ scale: 1.08, boxShadow: '0 0 20px rgba(139,92,246,0.3)' }}
          whileTap={{ scale: 0.92 }}
          aria-label="Send message"
        >
          {isSending ? (
            <motion.div
              className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white"
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            />
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          )}
        </motion.button>
      </motion.div>

      <AnimatePresence>
        {isDragOver && (
          <motion.div
            className="absolute inset-0 z-30 flex items-center justify-center rounded-2xl border-2 border-dashed border-cyan-400/40 bg-cyan-500/[0.06] backdrop-blur-sm pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="text-center">
              <motion.span
                className="text-4xl block mb-2"
                animate={{ scale: [1, 1.15, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                📎
              </motion.span>
              <p className="text-sm font-semibold text-cyan-400/80">Drop image to attach</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
