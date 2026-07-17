'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export function MarkdownRenderer({ content, className = '' }: MarkdownRendererProps) {
  return (
    <div className={`markdown-body ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="text-lg font-bold text-white mt-4 mb-2 pb-2 border-b border-white/10">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-base font-bold text-white mt-4 mb-2 pb-1.5 border-b border-white/[0.06]">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-sm font-bold text-white/90 mt-3 mb-1.5">
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="text-xs font-bold text-white/80 mt-2 mb-1 uppercase tracking-wider">
              {children}
            </h4>
          ),
          p: ({ children }) => (
            <p className="text-sm text-white/80 leading-relaxed mb-2 last:mb-0">
              {children}
            </p>
          ),
          strong: ({ children }) => (
            <strong className="font-bold text-white">
              {children}
            </strong>
          ),
          em: ({ children }) => (
            <em className="italic text-white/70">
              {children}
            </em>
          ),
          ul: ({ children }) => (
            <ul className="list-none space-y-1 my-2 ml-1">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-none space-y-1 my-2 ml-1">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="flex items-start gap-2 text-sm text-white/80 leading-relaxed list-none">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400/60" />
              <span>{children}</span>
            </li>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-3 border-l-2 border-violet-400/40 bg-violet-500/[0.06] rounded-r-lg px-4 py-2 my-2">
              <div className="text-sm text-white/70 italic leading-relaxed">
                {children}
              </div>
            </blockquote>
          ),
          code: ({ className: codeClassName, children, ...props }) => {
            const match = /language-(\w+)/.exec(codeClassName || '');
            const isInline = !match && !codeClassName;

            if (isInline) {
              return (
                <code className="rounded-md bg-white/[0.08] px-1.5 py-0.5 text-xs font-mono text-cyan-300 border border-white/[0.06]" {...props}>
                  {children}
                </code>
              );
            }

            return (
              <div className="my-2 rounded-xl overflow-hidden border border-white/[0.08] bg-slate-900/80">
                {match && (
                  <div className="flex items-center justify-between bg-white/[0.04] px-4 py-1.5 border-b border-white/[0.06]">
                    <span className="text-[10px] font-mono text-white/40 uppercase tracking-wider">
                      {match[1]}
                    </span>
                  </div>
                )}
                <pre className="p-4 overflow-x-auto">
                  <code className="text-xs font-mono text-emerald-300/80 leading-relaxed" {...props}>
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
              className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2 decoration-cyan-400/30 hover:decoration-cyan-300/50 transition-colors"
            >
              {children}
            </a>
          ),
          hr: () => (
            <hr className="my-4 border-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          ),
          table: ({ children }) => (
            <div className="my-3 overflow-x-auto rounded-xl border border-white/[0.08]">
              <table className="w-full text-xs">{children}</table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-white/[0.04] border-b border-white/[0.08]">{children}</thead>
          ),
          tbody: ({ children }) => (
            <tbody className="divide-y divide-white/[0.04]">{children}</tbody>
          ),
          tr: ({ children }) => (
            <tr className="hover:bg-white/[0.02] transition-colors">{children}</tr>
          ),
          th: ({ children }) => (
            <th className="px-3 py-2 text-left font-semibold text-white/70 uppercase tracking-wider">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-3 py-2 text-white/60">{children}</td>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
