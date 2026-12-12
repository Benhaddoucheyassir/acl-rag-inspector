'use client';

import type { AclVerdict, EvaluatedChunk, InlineCitation } from '@/types/rag';
import { cn } from '@/lib/utils';
import {
  CheckCircle2,
  EyeOff,
  Lock,
  ArrowUpDown,
  AlertTriangle,
} from 'lucide-react';

export type ChunkFilterTab = 'ALL' | 'CONTEXT' | 'ALLOW' | 'REDACT' | 'DENY';

interface ChunkListProps {
  chunks: EvaluatedChunk[];
  citations: InlineCitation[];
  filterTab: ChunkFilterTab;
  onChangeFilterTab: (tab: ChunkFilterTab) => void;
  selectedChunkId: string | null;
  onSelectChunk: (chunkId: string) => void;
}

const VERDICT_CONFIG: Record<
  AclVerdict,
  {
    pill: string;
    border: string;
    icon: typeof CheckCircle2;
  }
> = {
  ALLOW: {
    pill: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
    border: 'hover:border-emerald-500/40',
    icon: CheckCircle2,
  },
  REDACT: {
    pill: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
    border: 'hover:border-amber-500/40',
    icon: EyeOff,
  },
  DENY: {
    pill: 'border-rose-500/35 bg-rose-500/10 text-rose-300',
    border: 'hover:border-rose-500/40',
    icon: Lock,
  },
};

const CLASSIFICATION_STYLES: Record<string, string> = {
  'L1 PUBLIC': 'text-zinc-400 bg-zinc-800/80 border-zinc-700',
  'L2 INTERNAL': 'text-sky-300 bg-sky-950/60 border-sky-800/60',
  'L3 CONFIDENTIAL': 'text-amber-300 bg-amber-950/60 border-amber-800/60',
  'L4 RESTRICTED': 'text-rose-300 bg-rose-950/60 border-rose-800/60',
};

function renderSnippet(text: string) {
  const parts = text.split(/(\[REDACTED:[A-Z_]+\])/g);
  return parts.map((part, idx) =>
    part.startsWith('[REDACTED:') && part.endsWith(']') ? (
      <span
        key={idx}
        className="mx-0.5 rounded border border-amber-500/35 bg-amber-500/15 px-1 py-0.2 font-mono text-[10px] text-amber-300"
      >
        {part}
      </span>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

export function ChunkList({
  chunks,
  citations,
  filterTab,
  onChangeFilterTab,
  selectedChunkId,
  onSelectChunk,
}: ChunkListProps) {
  const counts = {
    ALL: chunks.length,
    CONTEXT: chunks.filter((c) => c.inContext).length,
    ALLOW: chunks.filter((c) => c.acl.verdict === 'ALLOW').length,
    REDACT: chunks.filter((c) => c.acl.verdict === 'REDACT').length,
    DENY: chunks.filter((c) => c.acl.verdict === 'DENY').length,
  };

  const filtered = chunks.filter((item) => {
    if (filterTab === 'ALL') return true;
    if (filterTab === 'CONTEXT') return item.inContext;
    return item.acl.verdict === filterTab;
  });

  const citationMap = new Map(citations.map((c) => [c.chunkId, c]));

  const tabs: Array<{ id: ChunkFilterTab; label: string }> = [
    { id: 'ALL', label: 'All Evaluated' },
    { id: 'CONTEXT', label: 'In Context' },
    { id: 'ALLOW', label: 'Allowed' },
    { id: 'REDACT', label: 'Redacted' },
    { id: 'DENY', label: 'Denied' },
  ];

  return (
    <section className="flex flex-col gap-2.5">
      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-border-subtle bg-surface-1 p-1">
          {tabs.map((tab) => {
            const active = filterTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeFilterTab(tab.id)}
                className={cn(
                  'flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                  active
                    ? 'bg-surface-3 text-zinc-100 shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                )}
              >
                <span>{tab.label}</span>
                <span className="font-mono text-[10px] text-zinc-500">
                  {counts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="font-mono text-[11px] text-zinc-500">
          Ranked by Hybrid Score · Click any chunk for PDP trace
        </div>
      </div>

      {/* Chunk Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border-subtle bg-surface-1/50 p-8 text-center font-mono text-xs text-zinc-500">
          No candidate chunks match filter [{filterTab}].
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((item) => {
            const { chunk, scores, acl, inContext, postFilterDropped } = item;
            const verdictCfg = VERDICT_CONFIG[acl.verdict];
            const VerdictIcon = verdictCfg.icon;
            const isSelected = selectedChunkId === chunk.id;
            const citation = citationMap.get(chunk.id);
            const rankDelta = scores.bm25Rank - scores.semanticRank;

            return (
              <article
                key={chunk.id}
                id={`chunk-card-${chunk.id}`}
                onClick={() => onSelectChunk(chunk.id)}
                className={cn(
                  'cursor-pointer rounded-lg border bg-surface-1 p-3.5 transition-all',
                  isSelected
                    ? 'border-sky-400/70 bg-surface-2/80 ring-1 ring-sky-400/30'
                    : cn('border-border-subtle', verdictCfg.border),
                  acl.verdict === 'DENY' && !isSelected && 'bg-surface-1/65'
                )}
              >
                {/* Top Metadata Row */}
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-zinc-400">
                      #{scores.hybridRank}
                    </span>
                    <span className="font-mono text-xs font-semibold text-zinc-100">
                      {chunk.docId}
                    </span>
                    <span className="text-xs text-zinc-400">
                      {chunk.section}
                    </span>
                    {citation && (
                      <span className="rounded border border-sky-500/40 bg-sky-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-sky-300">
                        CITED [{citation.index}]
                      </span>
                    )}
                    {inContext && !citation && (
                      <span className="rounded border border-zinc-700 bg-surface-3 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                        IN CONTEXT
                      </span>
                    )}
                    {postFilterDropped && (
                      <span
                        title="This denied chunk consumed a Top-K slot under naive post-filtering"
                        className="inline-flex items-center gap-1 rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-300"
                      >
                        <AlertTriangle className="h-2.5 w-2.5" />
                        TOP-K SLOT WASTED
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span
                      className={cn(
                        'rounded border px-1.5 py-0.5 font-mono text-[10px]',
                        CLASSIFICATION_STYLES[chunk.classification]
                      )}
                    >
                      {chunk.classification}
                    </span>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] font-semibold',
                        verdictCfg.pill
                      )}
                    >
                      <VerdictIcon className="h-3 w-3" />
                      {acl.verdict}
                    </span>
                  </div>
                </div>

                {/* Hybrid Score Bar Strip */}
                <div className="mb-2.5 grid grid-cols-1 gap-2 rounded-md border border-border-subtle/80 bg-surface-0/80 px-2.5 py-2 sm:grid-cols-3">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between font-mono text-[10px]">
                      <span className="text-zinc-400">HYBRID</span>
                      <span className="font-semibold text-zinc-100">
                        {(scores.hybridScore * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-3">
                      <div
                        className="h-full rounded-full bg-zinc-200 transition-all"
                        style={{
                          width: `${Math.min(100, scores.hybridScore * 100)}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between font-mono text-[10px]">
                      <span className="text-teal-400">
                        BM25 (#{scores.bm25Rank})
                      </span>
                      <span className="text-zinc-300">
                        {scores.bm25Raw.toFixed(2)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-3">
                      <div
                        className="h-full rounded-full bg-teal-400/80 transition-all"
                        style={{
                          width: `${Math.min(100, scores.bm25Norm * 100)}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between font-mono text-[10px]">
                      <span className="text-sky-400">
                        SEMANTIC (#{scores.semanticRank})
                      </span>
                      <span className="flex items-center gap-1 text-zinc-300">
                        {scores.semanticCosine.toFixed(2)}
                        {Math.abs(rankDelta) >= 3 && (
                          <span
                            title={`Rank divergence: BM25 #${scores.bm25Rank} vs Semantic #${scores.semanticRank}`}
                            className="inline-flex items-center text-[9px] text-sky-400"
                          >
                            <ArrowUpDown className="h-2.5 w-2.5" />
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-3">
                      <div
                        className="h-full rounded-full bg-sky-400/80 transition-all"
                        style={{
                          width: `${Math.min(100, scores.semanticNorm * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Payload or Locked Policy Banner */}
                {acl.verdict === 'DENY' ? (
                  <div className="flex items-start justify-between gap-3 rounded-md border border-rose-500/20 bg-rose-950/20 px-3 py-2">
                    <div className="flex items-start gap-2">
                      <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                      <div>
                        <div className="font-mono text-[11px] font-semibold text-rose-300">
                          {acl.policyId}
                        </div>
                        <p className="text-xs text-rose-200/80">{acl.summary}</p>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-zinc-500">
                      PAYLOAD WITHHELD
                    </span>
                  </div>
                ) : (
                  <div>
                    <p className="line-clamp-2 text-xs leading-relaxed text-zinc-300">
                      {renderSnippet(acl.effectiveContent)}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-zinc-500">
                      <span>
                        {acl.policyId} · Owner: {chunk.ownerDept}
                      </span>
                      {scores.matchedTerms.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1">
                          <span>TERMS:</span>
                          {scores.matchedTerms.slice(0, 4).map((t) => (
                            <span
                              key={t.term}
                              className="rounded bg-surface-2 px-1 py-0.2 text-teal-300"
                            >
                              {t.term}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
