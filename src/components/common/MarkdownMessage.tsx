import { useRef, useState, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

function CodeBlock({
  language,
  code,
}: {
  language?: string;
  code: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard errors
    }
  }

  return (
    <div className="my-2.5 overflow-hidden rounded-xl border border-border bg-surface-input">
      <div className="flex items-center justify-between border-b border-border bg-surface-hover px-3 py-1.5 text-[11px] text-text-muted">
        <span className="font-mono uppercase">{language || 'code'}</span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-text-secondary transition hover:bg-surface-card hover:text-text"
        >
          {copied ? (
            <>
              <Check size={12} className="text-emerald-500" />
              Copied
            </>
          ) : (
            <>
              <Copy size={12} />
              Copy
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed text-text">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export interface MarkdownMessageProps {
  content: string;
  className?: string;
  onToggleCheckbox?: (checkboxIndex: number, nextChecked: boolean) => void;
}

export function toggleMarkdownCheckboxAt(
  markdown: string,
  checkboxIndex: number,
): string {
  let current = 0;
  return markdown.replace(
    /^(\s*(?:[-*+]|\d+\.)\s+\[)([ xX])(\])/gm,
    (full, prefix: string, mark: string, suffix: string) => {
      if (current === checkboxIndex) {
        current += 1;
        const nextMark = mark === ' ' ? 'x' : ' ';
        return `${prefix}${nextMark}${suffix}`;
      }
      current += 1;
      return full;
    },
  );
}

export function MarkdownMessage({
  content,
  className = '',
  onToggleCheckbox,
}: MarkdownMessageProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={containerRef}
      className={`min-w-0 space-y-2 break-words text-sm leading-relaxed ${className}`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="mt-3 mb-1.5 text-lg font-bold text-text first:mt-0">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="mt-3 mb-1.5 text-base font-semibold text-text first:mt-0">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="mt-2.5 mb-1 text-sm font-semibold text-text first:mt-0">
              {children}
            </h3>
          ),
          p: ({ children }) => <p className="leading-relaxed">{children}</p>,
          ul: ({ className: ulClassName, children }) => (
            <ul
              className={
                ulClassName?.includes('contains-task-list')
                  ? 'list-none space-y-1 pl-0'
                  : 'list-disc space-y-1 pl-5'
              }
            >
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal space-y-1 pl-5">{children}</ol>
          ),
          li: ({ className: liClassName, children }) => (
            <li
              className={
                liClassName?.includes('task-list-item')
                  ? 'flex items-start gap-1.5 leading-relaxed'
                  : 'leading-relaxed'
              }
            >
              {children}
            </li>
          ),
          input: ({ type, checked }) => {
            if (type !== 'checkbox') {
              return <input type={type} defaultChecked={checked} />;
            }
            const isChecked = Boolean(checked);
            const canToggle = Boolean(onToggleCheckbox);
            return (
              <input
                type="checkbox"
                checked={isChecked}
                disabled={!canToggle}
                onChange={(event) => {
                  if (!onToggleCheckbox) return;
                  const checkboxes = containerRef.current?.querySelectorAll(
                    'input[type="checkbox"]',
                  );
                  const idx = checkboxes
                    ? Array.from(checkboxes).indexOf(event.currentTarget)
                    : -1;
                  if (idx >= 0) {
                    onToggleCheckbox(idx, !isChecked);
                  }
                }}
                className={`mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-border accent-primary align-middle ${
                  canToggle ? 'cursor-pointer' : 'cursor-default'
                }`}
              />
            );
          },
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-primary/60 pl-3 text-text-secondary italic">
              {children}
            </blockquote>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-primary-soft underline underline-offset-2 hover:text-primary-subtle"
            >
              {children}
            </a>
          ),
          hr: () => <hr className="my-3 border-border" />,
          table: ({ children }) => (
            <div className="my-2.5 overflow-x-auto rounded-lg border border-border">
              <table className="w-full border-collapse text-left text-xs">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="border-b border-border bg-surface-hover text-text-muted">
              {children}
            </thead>
          ),
          th: ({ children }) => (
            <th className="px-3 py-2 font-semibold">{children}</th>
          ),
          td: ({ children }) => (
            <td className="border-t border-border px-3 py-2">{children}</td>
          ),
          pre: ({ children }) => <>{children}</>,
          code: ({ className: codeClassName, children }) => {
            const match = /language-(\w+)/.exec(codeClassName || '');
            const rawText = String(children ?? '').replace(/\n$/, '');
            const isBlock = Boolean(match) || rawText.includes('\n');

            if (isBlock) {
              return <CodeBlock language={match?.[1]} code={rawText} />;
            }

            return (
              <code className="rounded bg-surface-input px-1.5 py-0.5 font-mono text-xs text-primary-soft">
                {children as ReactNode}
              </code>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

