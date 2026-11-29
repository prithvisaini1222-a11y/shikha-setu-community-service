'use client';

import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';

interface MarkdownMathRendererProps {
  content: string;
  className?: string;
}

/**
 * Normalizes \(...\) and \[...\] delimiters produced by LLMs into
 * standard $...$ and $$...$$ syntax so remark-math + KaTeX render crisply.
 */
function normalizeMathDelimiters(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/\\\[([\s\S]*?)\\\]/g, (_, expr) => `\n$$\n${expr.trim()}\n$$\n`)
    .replace(/\\\(([\s\S]*?)\\\)/g, (_, expr) => `$${expr.trim()}$`);
}

export function MarkdownMathRenderer({ content, className = '' }: MarkdownMathRendererProps) {
  const normalized = normalizeMathDelimiters(content);

  return (
    <div className={`text-[13.5px] sm:text-sm text-[#1F2D24] leading-[1.65] space-y-2.5 break-words ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          h1: ({ children }) => (
            <h3 className="text-[15px] font-bold text-[#18261E] mt-3 mb-1">{children}</h3>
          ),
          h2: ({ children }) => (
            <h4 className="text-[14px] font-bold text-[#18261E] mt-2.5 mb-1">{children}</h4>
          ),
          h3: ({ children }) => (
            <h5 className="text-[13.5px] font-bold text-[#18261E] mt-2 mb-0.5">{children}</h5>
          ),
          p: ({ children }) => <p className="leading-[1.65]">{children}</p>,
          ul: ({ children }) => (
            <ul className="list-disc pl-5 space-y-1 text-[#1F2D24]">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-5 space-y-1.5 text-[#1F2D24]">{children}</ol>
          ),
          li: ({ children }) => <li className="leading-[1.6]">{children}</li>,
          strong: ({ children }) => (
            <strong className="font-semibold text-[#18261E]">{children}</strong>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-[#4F9D69] bg-[#F4F8F5] px-3.5 py-2 rounded-r-lg text-[#25352B] text-[13px] my-2">
              {children}
            </blockquote>
          ),
          code: ({ className: codeCls, children, ...props }) => {
            const isBlock = Boolean(codeCls && codeCls.includes('language-'));
            if (isBlock) {
              return (
                <pre className="overflow-x-auto bg-[#F4F7F4] border border-[#E2E8E0] rounded-xl p-3 text-xs font-mono text-[#18261E] my-2">
                  <code className={codeCls} {...props}>
                    {children}
                  </code>
                </pre>
              );
            }
            return (
              <code
                className="px-1.5 py-0.5 rounded bg-[#EEF7F0] text-[#1B4D2F] font-mono text-[12px]"
                {...props}
              >
                {children}
              </code>
            );
          },
          table: ({ children }) => (
            <div className="overflow-x-auto my-2 rounded-xl border border-[#E2E8E0]">
              <table className="w-full text-xs text-left border-collapse">{children}</table>
            </div>
          ),
          th: ({ children }) => (
            <th className="bg-[#F4F7F4] font-semibold text-[#18261E] px-3 py-2 border-b border-[#E2E8E0]">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-3 py-2 border-b border-[#E2E8E0]/60 text-[#25352B]">{children}</td>
          ),
        }}
      >
        {normalized}
      </ReactMarkdown>
    </div>
  );
}
