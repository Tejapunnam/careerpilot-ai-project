import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Loader2, Send, Trash2 } from 'lucide-react';
import type { MentorMessage, StudentProfile } from '../types';
import { ErrorBanner } from './ErrorBanner';

interface MentorViewProps {
  profile: StudentProfile;
  messages: MentorMessage[];
  loading: boolean;
  isAnyAiBusy?: boolean;
  error: string | null;
  errorIsRateLimit?: boolean;
  onSendMessage: (message: string) => Promise<void>;
  onRetryLast?: () => void;
  onClearChat: () => void;
  onOpenDemoMode?: () => void;
  onDismissError: () => void;
}

const STARTER_PROMPTS = [
  'What should I focus on most over the next 2 weeks for campus placements?',
  'Review my current skill gaps and tell me how to prioritize them.',
  'How do I balance college exams with daily coding & project building?',
  'What kind of resume bullet points should I aim for from my target projects?',
];

function renderInlineMarkdown(text: string): ReactNode[] {
  // Split inline code first so asterisks inside `code` aren't treated as bold/italic
  const codeSegments = text.split(/(`[^`]+`)/g);
  const result: ReactNode[] = [];

  codeSegments.forEach((seg, segIdx) => {
    if (seg.startsWith('`') && seg.endsWith('`') && seg.length >= 2) {
      result.push(
        <code
          key={`code-${segIdx}`}
          className="rounded bg-slate-800/90 border border-slate-700/70 px-1.5 py-0.5 font-mono text-xs text-sky-300"
        >
          {seg.slice(1, -1)}
        </code>
      );
      return;
    }

    const boldSegments = seg.split(/(\*\*[^*]+\*\*)/g);
    boldSegments.forEach((bSeg, bIdx) => {
      if (bSeg.startsWith('**') && bSeg.endsWith('**') && bSeg.length >= 4) {
        result.push(
          <strong key={`b-${segIdx}-${bIdx}`} className="font-semibold text-white">
            {bSeg.slice(2, -2)}
          </strong>
        );
        return;
      }

      const italicSegments = bSeg.split(/(\*[^*\s][^*]*?\*)/g);
      italicSegments.forEach((iSeg, iIdx) => {
        if (iSeg.startsWith('*') && iSeg.endsWith('*') && iSeg.length >= 3) {
          result.push(
            <em key={`i-${segIdx}-${bIdx}-${iIdx}`} className="italic text-slate-100">
              {iSeg.slice(1, -1)}
            </em>
          );
        } else if (iSeg) {
          result.push(<span key={`t-${segIdx}-${bIdx}-${iIdx}`}>{iSeg}</span>);
        }
      });
    });
  });

  return result;
}

function isTableRow(line: string): boolean {
  const t = line.trim();
  return t.startsWith('|') && t.includes('|', 1);
}

function isTableSeparator(line: string): boolean {
  const t = line.trim();
  if (!t.includes('|')) return false;
  const cells = t
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function parseTableCells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

export function FormattedMentorText({ text }: { text: string }) {
  const safeText = typeof text === 'string' ? text.replace(/\r\n/g, '\n') : '';
  const lines = safeText.split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block ```lang
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length && lines[i].trim().startsWith('```')) {
        i++;
      }
      blocks.push(
        <div
          key={`codeblock-${i}`}
          className="my-2 rounded-xl border border-slate-700/80 bg-[#060A14] overflow-hidden"
        >
          {lang && (
            <div className="border-b border-slate-800 px-3.5 py-1.5 text-[11px] font-mono text-slate-400">
              {lang}
            </div>
          )}
          <pre className="overflow-x-auto p-3.5 text-xs font-mono text-sky-200 leading-relaxed">
            <code>{codeLines.join('\n')}</code>
          </pre>
        </div>
      );
      continue;
    }

    // Markdown table
    if (isTableRow(line) && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = parseTableCells(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && isTableRow(lines[i])) {
        rows.push(parseTableCells(lines[i]));
        i++;
      }
      blocks.push(
        <div
          key={`table-${i}`}
          className="my-2 overflow-x-auto rounded-xl border border-slate-800 bg-[#060A14]"
        >
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/70">
                {headers.map((h, hIdx) => (
                  <th key={hIdx} className="px-3.5 py-2.5 font-semibold text-white whitespace-nowrap">
                    {renderInlineMarkdown(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-slate-900/40">
                  {headers.map((_, cIdx) => (
                    <td key={cIdx} className="px-3.5 py-2.5 text-slate-300 align-top">
                      {renderInlineMarkdown(row[cIdx] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      blocks.push(<hr key={`hr-${i}`} className="border-slate-800 my-2" />);
      i++;
      continue;
    }

    // Headings
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const content = headingMatch[2];
      const sizeClass =
        level === 1
          ? 'text-base sm:text-lg'
          : level === 2
            ? 'text-base'
            : 'text-sm';
      blocks.push(
        <h4 key={`h-${i}`} className={`font-display font-semibold text-white pt-2 ${sizeClass}`}>
          {renderInlineMarkdown(content)}
        </h4>
      );
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2));
        i++;
      }
      blocks.push(
        <blockquote
          key={`quote-${i}`}
          className="border-l-2 border-blue-500/60 pl-3.5 py-1 text-slate-300 italic"
        >
          {renderInlineMarkdown(quoteLines.join(' '))}
        </blockquote>
      );
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ''));
        i++;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="list-disc pl-5 space-y-1.5 text-slate-200">
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInlineMarkdown(item)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="list-decimal pl-5 space-y-1.5 text-slate-200">
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInlineMarkdown(item)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (gather contiguous non-special lines)
    const paraLines: string[] = [trimmed];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('```') &&
      !/^#{1,4}\s+/.test(lines[i].trim()) &&
      !/^[-*+]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('> ') &&
      !isTableRow(lines[i])
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }

    blocks.push(
      <p key={`p-${i}`} className="leading-relaxed">
        {renderInlineMarkdown(paraLines.join(' '))}
      </p>
    );
  }

  return <div className="space-y-2.5 text-sm leading-relaxed text-slate-200">{blocks}</div>;
}

export function MentorView({
  profile,
  messages,
  loading,
  isAnyAiBusy = false,
  error,
  errorIsRateLimit = false,
  onSendMessage,
  onRetryLast,
  onClearChat,
  onOpenDemoMode,
  onDismissError,
}: MentorViewProps) {
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const safeMessages = Array.isArray(messages) ? messages : [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [safeMessages.length, loading]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading || isAnyAiBusy) return;
    setInput('');
    await onSendMessage(trimmed);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8.5rem)] lg:h-[calc(100vh-6rem)] max-w-5xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800/80 pb-5 shrink-0">
        <div>
          <p className="text-xs font-medium text-violet-400 mb-1">
            Module 07 · AI Career Mentor
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Personalized Career Guidance
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-400">
            Grounded in your {profile.branch} ({profile.academicYear}) profile · Target:{' '}
            {profile.targetRole}
          </p>
        </div>

        {safeMessages.length > 0 && (
          <button
            type="button"
            onClick={onClearChat}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0D1424] px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-rose-300 hover:border-rose-500/40 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear Conversation
          </button>
        )}
      </div>

      {error && (
        <div className="pt-4 shrink-0">
          <ErrorBanner
            message={error}
            isRateLimit={errorIsRateLimit}
            onRetry={onRetryLast}
            onOpenDemoMode={onOpenDemoMode}
            onDismiss={onDismissError}
          />
        </div>
      )}

      {/* Conversation Area */}
      <div className="flex-1 overflow-y-auto py-6 space-y-5 pr-1">
        {safeMessages.length === 0 ? (
          <div className="rounded-2xl border border-slate-800/90 bg-[#0B1120] p-6 sm:p-8 space-y-6">
            <div className="space-y-2 max-w-xl">
              <h2 className="font-display text-lg font-semibold text-white">
                Ask anything about your engineering career path
              </h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                Your mentor sees your live roadmap milestones, daily study tasks, skill gaps, and
                project milestones. Advice and estimates are tailored to your tracked progress.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={loading || isAnyAiBusy}
                  onClick={() => onSendMessage(prompt)}
                  className="text-left rounded-xl border border-slate-800 bg-[#060A14] p-4 text-xs sm:text-sm text-slate-300 hover:border-blue-500/50 hover:text-white disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          safeMessages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[92%] sm:max-w-[82%] rounded-2xl px-5 py-4 min-w-0 ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-800 bg-[#0B1120] text-slate-100'
                }`}
              >
                <p className="text-xs font-medium opacity-70 mb-1.5">
                  {msg.role === 'user'
                    ? profile.name
                    : msg.source === 'demo'
                      ? 'CareerPilot Mentor · Sample Demo Reply'
                      : 'CareerPilot Mentor'}
                </p>
                {msg.role === 'user' ? (
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                ) : (
                  <FormattedMentorText text={msg.content} />
                )}
              </div>
            </div>
          ))
        )}

        {loading && (
          <div className="flex justify-start">
            <div className="rounded-2xl border border-slate-800 bg-[#0B1120] px-5 py-4 flex items-center gap-3 text-sm text-slate-300">
              <Loader2 className="h-4 w-4 animate-spin text-blue-400" aria-hidden="true" />
              <span>Analyzing your profile & drafting guidance...</span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-slate-800/80 pt-4 flex items-center gap-3 shrink-0"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about interviews, DSA vs development balance, project depth, or placements..."
          className="flex-1 rounded-xl border border-slate-800 bg-[#0B1120] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none min-w-0"
        />
        <button
          type="submit"
          disabled={loading || isAnyAiBusy || !input.trim()}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
}
