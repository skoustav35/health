'use client';

import { useCallback, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { IconCopy, IconCheck } from './chat-icons';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

/** Extracts the raw text of a fenced block so it can be copied verbatim. */
function nodeText(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join('');
  if (typeof node === 'object') {
    const props = (node as { props?: { children?: React.ReactNode } }).props;
    if (props) return nodeText(props.children);
  }
  return '';
}

function CodeCopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable — silently ignore */
    }
  }, [value]);

  return (
    <button type="button" onClick={copy} className="md-code-copy" aria-label={copied ? 'Copied' : 'Copy code'}>
      {copied ? <IconCheck size={12} strokeWidth={2.4} /> : <IconCopy size={12} />}
      <span>{copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
}

/**
 * Reading-optimised markdown for the wide, borderless assistant column.
 *
 * Scale is tuned for long clinical output: 15px body on 1.75 leading, a clearer
 * heading hierarchy with real top margins, list markers aligned to the text
 * baseline, and tables with sticky headers + zebra rows. The component map is
 * otherwise identical to before (remarkGfm retained).
 */
export function MarkdownRenderer({ content, className = '' }: MarkdownRendererProps) {
  return (
    <div className={`markdown-body ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="mt-5 mb-3 border-b border-white/10 pb-2 text-[18px] font-bold leading-snug tracking-tight text-white first:mt-0 sm:mt-6 sm:text-[20px]">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="mt-5 mb-2.5 border-b border-white/[0.07] pb-1.5 text-[16px] font-bold leading-snug tracking-tight text-white first:mt-0 sm:mt-6 sm:text-[17px]">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="mt-4 mb-2 text-[14.5px] font-bold leading-snug text-white/92 first:mt-0 sm:mt-5 sm:text-[15.5px]">
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="mt-4 mb-1.5 text-[11.5px] font-bold uppercase tracking-[0.14em] text-cyan-300/70 first:mt-0">
              {children}
            </h4>
          ),
          p: ({ children }) => (
            <p className="mb-3 text-[14px] leading-[1.75] text-white/80 last:mb-0 sm:mb-3.5 sm:text-[15px]">
              {children}
            </p>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-white">
              {children}
            </strong>
          ),
          em: ({ children }) => (
            <em className="italic text-white/70">
              {children}
            </em>
          ),
          ul: ({ children }) => (
            <ul className="md-ul my-3.5 list-none space-y-2">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="md-ol my-3.5 list-none space-y-2">
              {children}
            </ol>
          ),
          li: ({ children, className: liClass }) => {
            // GFM task-list items already render their own checkbox — they must
            // not also get a bullet. Everything else gets a marker whose shape
            // (dot vs. number) is decided by the parent list in CSS, keeping it
            // aligned to the first text baseline instead of the box top.
            const isTask = (liClass || '').includes('task-list-item');
            return (
              <li className={`md-li ${isTask ? 'md-li-task' : ''}`}>
                {!isTask && <span className="md-marker" aria-hidden />}
                <span className="min-w-0 flex-1">{children}</span>
              </li>
            );
          },
          blockquote: ({ children }) => (
            <blockquote className="my-3 rounded-r-xl border-l-[3px] border-violet-400/45 bg-violet-500/[0.07] px-3 py-2 sm:my-4 sm:px-4 sm:py-2.5">
              <div className="text-[13.5px] italic leading-[1.7] text-white/72 sm:text-[14.5px]">
                {children}
              </div>
            </blockquote>
          ),
          code: ({ className: codeClassName, children, ...props }) => {
            const match = /language-(\w+)/.exec(codeClassName || '');
            const isInline = !match && !codeClassName;

            if (isInline) {
              return (
                <code className="rounded-md border border-white/[0.07] bg-white/[0.08] px-1.5 py-0.5 font-mono text-[13px] text-cyan-300" {...props}>
                  {children}
                </code>
              );
            }

            const raw = nodeText(children);

            return (
              <div className="md-code group/code my-3 overflow-hidden rounded-xl border border-white/[0.08] bg-slate-900/80 sm:my-4">
                <div className="flex items-center justify-between border-b border-white/[0.06] bg-white/[0.04] px-3 py-1.5 sm:px-4">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-white/40">
                    {match ? match[1] : 'code'}
                  </span>
                  <CodeCopyButton value={raw} />
                </div>
                <pre className="overflow-x-auto p-3 sm:p-4">
                  <code className="font-mono text-[11.5px] leading-relaxed text-emerald-300/85 sm:text-[12.5px]" {...props}>
                    {children}
                  </code>
                </pre>
              </div>
            );
          },
          pre: ({ children }) => (
            <div>{children}</div>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-cyan-400 underline decoration-cyan-400/30 underline-offset-2 transition-colors hover:text-cyan-300 hover:decoration-cyan-300/50"
            >
              {children}
            </a>
          ),
          hr: () => (
            <hr className="my-6 h-px border-0 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          ),
          table: ({ children }) => (
            <div className="md-table-wrap my-3 max-h-[380px] overflow-auto rounded-xl border border-white/[0.08] sm:my-4 sm:max-h-[440px]">
              <table className="w-full border-collapse text-[12px] sm:text-[13px]">{children}</table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="md-thead">{children}</thead>
          ),
          tbody: ({ children }) => (
            <tbody className="md-tbody divide-y divide-white/[0.04]">{children}</tbody>
          ),
          tr: ({ children }) => (
            <tr className="transition-colors hover:bg-white/[0.035]">{children}</tr>
          ),
          th: ({ children }) => (
            <th className="whitespace-nowrap px-3.5 py-2.5 text-left text-[11px] font-bold uppercase tracking-wider text-white/70">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-3.5 py-2.5 align-top leading-relaxed text-white/70">{children}</td>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
