'use client';

import type { SynthesizedAnswer } from '@/types/rag';
import { cn } from '@/lib/utils';
import {
  CheckCircle2,
  ShieldAlert,
  EyeOff,
  FileSearch,
  Quote,
} from 'lucide-react';

interface AnswerPanelProps {
  answer: SynthesizedAnswer;
  activeChunkId: string | null;
  onSelectCitation: (chunkId: string) => void;
}

function renderTextWithRedactionBadges(text: string) {
  const parts = text.split(/(\[REDACTED:[A-Z_]+\])/g);
  return parts.map((part, idx) => {
    if (part.startsWith('[REDACTED:') && part.endsWith(']')) {
      return (
        <span
          key={idx}
          className="mx-0.5 inline-flex items-center rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.2 font-mono text-[11px] font-medium text-amber-300"
        >
          {part}
        </span>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function AnswerPanel({
  answer,
  activeChunkId,
  onSelectCitation,
}: AnswerPanelProps) {
  const statusStyles = {
    GROUNDED: {
      border: 'border-emerald-500/30',
      badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
      icon: CheckCircle2,
      label: 'VERIFIED GROUNDED',
    },
    PARTIAL_REDACTED: {
      border: 'border-amber-500/30',
      badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
      icon: EyeOff,
      label: 'GROUNDED · PII MASKED',
    },
    REFUSED_ACL: {
      border: 'border-rose-500/35',
      badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
      icon: ShieldAlert,
      label: 'FAIL-CLOSED ACL REFUSAL',
    },
    NO_MATCH: {
      border: 'border-zinc-700',
      badge: 'bg-zinc-800 text-zinc-400 border-zinc-700',
      icon: FileSearch,
      label: 'NO CANDIDATE MATCH',
    },
  }[answer.status];

  const StatusIcon = statusStyles.icon;

  return (
    <section
      className={cn(
        'rounded-lg border bg-surface-1 p-4 shadow-panel transition-colors',
        statusStyles.border
      )}
    >
      {/* Header Row */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wide',
              statusStyles.badge
            )}
          >
            <StatusIcon className="h-3 w-3" />
            {statusStyles.label}
          </span>
          <h2 className="text-xs font-medium text-zinc-300">
            {answer.headline}
          </h2>
        </div>

        <div className="flex items-center gap-2 font-mono text-[10px]">
          <span
            className={cn(
              'rounded border px-1.5 py-0.5',
              answer.verification.zeroLeakageVerified
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
            )}
          >
            {answer.verification.zeroLeakageVerified
              ? 'ZERO-LEAKAGE VERIFIED'
              : 'LEAKAGE ALERT'}
          </span>
          {answer.citations.length > 0 && (
            <span className="rounded border border-border-subtle bg-surface-2 px-1.5 py-0.5 text-zinc-400">
              {answer.verification.citationCoveragePct}% CITED
            </span>
          )}
        </div>
      </div>

      {/* Synthesized Grounded Segments */}
      <div className="space-y-2.5">
        {answer.segments.map((seg, idx) => (
          <div
            key={idx}
            className={cn(
              'text-[13px] leading-relaxed',
              answer.status === 'REFUSED_ACL'
                ? 'rounded-md border border-rose-500/20 bg-rose-950/20 p-3 text-rose-200/90'
                : 'text-zinc-200'
            )}
          >
            {renderTextWithRedactionBadges(seg.text)}
            {seg.citationIndices.map((citIdx) => {
              const cit = answer.citations.find((c) => c.index === citIdx);
              if (!cit) return null;
              const isSelected = activeChunkId === cit.chunkId;
              return (
                <button
                  key={citIdx}
                  type="button"
                  onClick={() => onSelectCitation(cit.chunkId)}
                  title={`Inspect ${cit.docId} ${cit.section} (${cit.aclVerdict})`}
                  className={cn(
                    'ml-1.5 inline-flex items-center gap-1 rounded border px-1.5 py-0.5 align-baseline font-mono text-[10px] font-semibold transition-all',
                    cit.aclVerdict === 'REDACT'
                      ? isSelected
                        ? 'border-amber-400 bg-amber-500/30 text-amber-100'
                        : 'border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
                      : isSelected
                        ? 'border-sky-400 bg-sky-500/30 text-sky-100'
                        : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                  )}
                >
                  [{cit.index}] {cit.chunkId}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Clickable Citation Verification Strip */}
      {answer.citations.length > 0 && (
        <div className="mt-3.5 border-t border-border-subtle pt-2.5">
          <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
            <Quote className="h-3 w-3" />
            Verified Source Provenance (click to inspect chunk trace)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {answer.citations.map((cit) => {
              const active = activeChunkId === cit.chunkId;
              return (
                <button
                  key={cit.index}
                  type="button"
                  onClick={() => onSelectCitation(cit.chunkId)}
                  className={cn(
                    'flex items-center gap-1.5 rounded border px-2 py-1 font-mono text-[11px] transition-all',
                    active
                      ? 'border-sky-400/70 bg-sky-500/15 text-sky-100'
                      : 'border-border-subtle bg-surface-2/80 text-zinc-300 hover:border-zinc-600 hover:text-white'
                  )}
                >
                  <span
                    className={cn(
                      'font-semibold',
                      cit.aclVerdict === 'REDACT'
                        ? 'text-amber-400'
                        : 'text-emerald-400'
                    )}
                  >
                    [{cit.index}]
                  </span>
                  <span>{cit.docId}</span>
                  <span className="text-zinc-500">·</span>
                  <span className="text-zinc-400">
                    {(cit.score * 100).toFixed(0)}%
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
