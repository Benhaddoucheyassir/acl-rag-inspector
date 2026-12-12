'use client';

import { useState } from 'react';
import type { EvaluatedChunk, Principal } from '@/types/rag';
import type { RoleMatrixRow } from '@/lib/engine/policy';
import { cn } from '@/lib/utils';
import {
  Shield,
  Check,
  X,
  Eye,
  EyeOff,
  GitCompare,
  FileCode2,
  KeyRound,
  Cpu,
  AlertOctagon,
} from 'lucide-react';

interface InspectorDrawerProps {
  selectedChunk: EvaluatedChunk | null;
  principals: Principal[];
  activePrincipalId: string;
  onSelectPrincipal: (id: string) => void;
  onSelectChunk: (chunkId: string) => void;
  roleMatrix: RoleMatrixRow[];
}

type InspectorTab = 'forensics' | 'matrix';

const OUTCOME_STYLE = {
  PASS: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
  FAIL: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  MASK: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  OVERRIDE: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
};

function renderPayloadWithMasks(text: string) {
  const parts = text.split(/(\[REDACTED:[A-Z_]+\])/g);
  return parts.map((part, idx) =>
    part.startsWith('[REDACTED:') && part.endsWith(']') ? (
      <span
        key={idx}
        className="mx-0.5 rounded border border-amber-500/40 bg-amber-500/15 px-1 py-0.2 font-mono text-[11px] text-amber-300"
      >
        {part}
      </span>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

export function InspectorDrawer({
  selectedChunk,
  principals,
  activePrincipalId,
  onSelectPrincipal,
  onSelectChunk,
  roleMatrix,
}: InspectorDrawerProps) {
  const [tab, setTab] = useState<InspectorTab>('forensics');
  const [adminRevealDenied, setAdminRevealDenied] = useState(false);

  return (
    <aside className="flex flex-col gap-3">
      <div className="rounded-lg border border-border-subtle bg-surface-1 shadow-panel">
        {/* Tabs */}
        <div className="grid grid-cols-2 border-b border-border-subtle p-1">
          <button
            type="button"
            onClick={() => setTab('forensics')}
            className={cn(
              'flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors',
              tab === 'forensics'
                ? 'bg-surface-3 text-zinc-100'
                : 'text-zinc-400 hover:text-zinc-200'
            )}
          >
            <FileCode2 className="h-3.5 w-3.5" />
            Chunk Forensics
          </button>
          <button
            type="button"
            onClick={() => setTab('matrix')}
            className={cn(
              'flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors',
              tab === 'matrix'
                ? 'bg-surface-3 text-zinc-100'
                : 'text-zinc-400 hover:text-zinc-200'
            )}
          >
            <GitCompare className="h-3.5 w-3.5" />
            Role Access Matrix
          </button>
        </div>

        {/* TAB 1: CHUNK FORENSICS */}
        {tab === 'forensics' && (
          <div className="p-3.5">
            {!selectedChunk ? (
              <div className="py-12 text-center font-mono text-xs text-zinc-500">
                Select any evaluated chunk to inspect its ACL rule trace and
                hybrid score decomposition.
              </div>
            ) : (
              <div className="space-y-4">
                {/* Chunk Header */}
                <div className="border-b border-border-subtle pb-3">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-zinc-100">
                      {selectedChunk.chunk.id}
                    </span>
                    <span
                      className={cn(
                        'rounded border px-2 py-0.5 font-mono text-[10px] font-semibold',
                        selectedChunk.acl.verdict === 'ALLOW' &&
                          'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
                        selectedChunk.acl.verdict === 'REDACT' &&
                          'border-amber-500/35 bg-amber-500/10 text-amber-300',
                        selectedChunk.acl.verdict === 'DENY' &&
                          'border-rose-500/35 bg-rose-500/10 text-rose-300'
                      )}
                    >
                      {selectedChunk.acl.verdict}
                    </span>
                  </div>
                  <div className="text-xs font-medium text-zinc-300">
                    {selectedChunk.chunk.docTitle}
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-zinc-500">
                    {selectedChunk.chunk.section} · Effective{' '}
                    {selectedChunk.chunk.effectiveDate}
                  </div>
                </div>

                {/* ACL Policy Decision Trace */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                      <Shield className="h-3.5 w-3.5" />
                      PDP Rule Evaluation Trace
                    </span>
                    <span className="font-mono text-[10px] text-zinc-500">
                      {selectedChunk.acl.policyId}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {selectedChunk.acl.ruleTrace.map((rule, idx) => (
                      <div
                        key={`${rule.ruleId}-${idx}`}
                        className="rounded-md border border-border-subtle bg-surface-0/70 p-2"
                      >
                        <div className="mb-0.5 flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-medium text-zinc-200">
                            {rule.label}
                          </span>
                          <span
                            className={cn(
                              'rounded border px-1.5 py-0.2 font-mono text-[9px] font-semibold',
                              OUTCOME_STYLE[rule.outcome]
                            )}
                          >
                            {rule.outcome}
                          </span>
                        </div>
                        <p className="text-[11px] leading-snug text-zinc-400">
                          {rule.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Hybrid Score Decomposition */}
                <div className="border-t border-border-subtle pt-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                      <Cpu className="h-3.5 w-3.5" />
                      Hybrid Score Breakdown
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-zinc-100">
                      {(selectedChunk.scores.hybridScore * 100).toFixed(1)}%
                    </span>
                  </div>

                  {/* Rank Comparison Strip */}
                  <div className="mb-3 grid grid-cols-3 gap-1.5 font-mono text-[10px]">
                    <div className="rounded border border-border-subtle bg-surface-0 p-2 text-center">
                      <div className="text-zinc-500">BM25 RANK</div>
                      <div className="mt-0.5 text-sm font-semibold text-teal-300">
                        #{selectedChunk.scores.bm25Rank}
                      </div>
                      <div className="text-[9px] text-zinc-500">
                        raw {selectedChunk.scores.bm25Raw.toFixed(2)}
                      </div>
                    </div>
                    <div className="rounded border border-border-subtle bg-surface-0 p-2 text-center">
                      <div className="text-zinc-500">VECTOR RANK</div>
                      <div className="mt-0.5 text-sm font-semibold text-sky-300">
                        #{selectedChunk.scores.semanticRank}
                      </div>
                      <div className="text-[9px] text-zinc-500">
                        cos {selectedChunk.scores.semanticCosine.toFixed(2)}
                      </div>
                    </div>
                    <div className="rounded border border-border-subtle bg-surface-0 p-2 text-center">
                      <div className="text-zinc-500">HYBRID RANK</div>
                      <div className="mt-0.5 text-sm font-semibold text-zinc-100">
                        #{selectedChunk.scores.hybridRank}
                      </div>
                      <div className="text-[9px] text-zinc-500">fused</div>
                    </div>
                  </div>

                  {/* BM25 Matched Terms */}
                  <div className="mb-3">
                    <div className="mb-1.5 font-mono text-[10px] text-teal-400">
                      BM25 LEXICAL MATCHES ({selectedChunk.scores.matchedTerms.length})
                    </div>
                    {selectedChunk.scores.matchedTerms.length === 0 ? (
                      <div className="rounded border border-border-subtle bg-surface-0/60 px-2.5 py-2 font-mono text-[10px] text-zinc-500">
                        Zero exact token overlap — surfaced via dense semantic
                        similarity.
                      </div>
                    ) : (
                      <div className="overflow-hidden rounded border border-border-subtle bg-surface-0/60">
                        <table className="w-full text-left font-mono text-[10px]">
                          <thead className="border-b border-border-subtle text-zinc-500">
                            <tr>
                              <th className="px-2 py-1 font-normal">Term</th>
                              <th className="px-2 py-1 text-right font-normal">TF</th>
                              <th className="px-2 py-1 text-right font-normal">IDF</th>
                              <th className="px-2 py-1 text-right font-normal">BM25</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border-subtle/60 text-zinc-300">
                            {selectedChunk.scores.matchedTerms
                              .slice(0, 6)
                              .map((m) => (
                                <tr key={m.term}>
                                  <td className="px-2 py-1 text-teal-300">
                                    {m.term}
                                  </td>
                                  <td className="px-2 py-1 text-right">
                                    {m.tf}
                                  </td>
                                  <td className="px-2 py-1 text-right text-zinc-400">
                                    {m.idf.toFixed(2)}
                                  </td>
                                  <td className="px-2 py-1 text-right font-semibold">
                                    +{m.contribution.toFixed(2)}
                                  </td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Activated Semantic Concept Axes */}
                  <div>
                    <div className="mb-1.5 font-mono text-[10px] text-sky-400">
                      ACTIVATED SEMANTIC AXES
                    </div>
                    {selectedChunk.scores.activatedConcepts.length === 0 ? (
                      <div className="rounded border border-border-subtle bg-surface-0/60 px-2.5 py-2 font-mono text-[10px] text-zinc-500">
                        No dominant domain concept axis fired.
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {selectedChunk.scores.activatedConcepts.map((c) => (
                          <div key={c.axis} className="space-y-0.5">
                            <div className="flex justify-between font-mono text-[10px]">
                              <span className="text-zinc-300">{c.axis}</span>
                              <span className="text-sky-300">
                                {(c.weight * 100).toFixed(1)}%
                              </span>
                            </div>
                            <div className="h-1 w-full overflow-hidden rounded-full bg-surface-3">
                              <div
                                className="h-full rounded-full bg-sky-400/80"
                                style={{
                                  width: `${Math.min(100, c.weight * 140)}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Chunk Payload & Redaction Audit */}
                <div className="border-t border-border-subtle pt-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                      <KeyRound className="h-3.5 w-3.5" />
                      Chunk Payload
                    </span>
                    {selectedChunk.acl.verdict === 'DENY' && (
                      <button
                        type="button"
                        onClick={() => setAdminRevealDenied((prev) => !prev)}
                        className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-surface-2 px-2 py-0.5 font-mono text-[10px] text-zinc-300 hover:border-zinc-500 hover:text-white"
                      >
                        {adminRevealDenied ? (
                          <>
                            <EyeOff className="h-3 w-3" /> Hide Blocked Text
                          </>
                        ) : (
                          <>
                            <Eye className="h-3 w-3" /> Audit Preview
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {selectedChunk.acl.verdict === 'DENY' ? (
                    adminRevealDenied ? (
                      <div className="rounded-md border border-rose-500/35 bg-rose-950/20 p-2.5">
                        <div className="mb-1.5 flex items-center gap-1 font-mono text-[10px] font-semibold text-rose-300">
                          <AlertOctagon className="h-3 w-3" />
                          ADMIN AUDIT VIEW — NEVER SENT TO LLM CONTEXT
                        </div>
                        <p className="text-xs leading-relaxed text-zinc-300">
                          {selectedChunk.chunk.content}
                        </p>
                      </div>
                    ) : (
                      <div className="rounded-md border border-rose-500/25 bg-surface-0 p-3 font-mono text-[11px] text-zinc-500">
                        Content withheld by {selectedChunk.acl.policyId}. Toggle
                        &ldquo;Audit Preview&rdquo; above to verify what would
                        have leaked without RBAC enforcement.
                      </div>
                    )
                  ) : (
                    <div className="space-y-2">
                      <div className="rounded-md border border-border-subtle bg-surface-0/80 p-2.5 text-xs leading-relaxed text-zinc-200">
                        {renderPayloadWithMasks(
                          selectedChunk.acl.effectiveContent
                        )}
                      </div>

                      {selectedChunk.acl.redactionsApplied.length > 0 && (
                        <div className="rounded-md border border-amber-500/30 bg-amber-500/5 p-2">
                          <div className="mb-1 font-mono text-[10px] font-semibold text-amber-300">
                            DYNAMIC PII REDACTIONS APPLIED (
                            {selectedChunk.acl.redactionsApplied.length})
                          </div>
                          <div className="space-y-1 font-mono text-[10px]">
                            {selectedChunk.acl.redactionsApplied.map(
                              (red, idx) => (
                                <div
                                  key={idx}
                                  className="flex items-center justify-between text-zinc-400"
                                >
                                  <span>{red.category}</span>
                                  <span className="text-amber-300">
                                    {red.replacement}
                                  </span>
                                </div>
                              )
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: CROSS-ROLE ACCESS DIFF MATRIX */}
        {tab === 'matrix' && (
          <div className="p-3.5">
            <p className="mb-3 text-[11px] leading-relaxed text-zinc-400">
              Live permission matrix across all 5 enterprise roles for the top
              evaluated chunks. Click any role header to switch principals or
              any row to inspect the chunk.
            </p>

            {roleMatrix.length === 0 ? (
              <div className="py-10 text-center font-mono text-xs text-zinc-500">
                Enter a query to generate the cross-role ACL diff matrix.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-md border border-border-subtle bg-surface-0">
                <table className="w-full border-collapse text-left font-mono text-[10px]">
                  <thead>
                    <tr className="border-b border-border-subtle bg-surface-2/60">
                      <th className="px-2 py-2 font-medium text-zinc-400">
                        Chunk
                      </th>
                      {principals.map((p) => {
                        const isActive = p.id === activePrincipalId;
                        return (
                          <th
                            key={p.id}
                            className={cn(
                              'cursor-pointer px-1.5 py-2 text-center font-medium transition-colors',
                              isActive
                                ? 'bg-sky-500/15 text-sky-300'
                                : 'text-zinc-400 hover:text-zinc-100'
                            )}
                            onClick={() => onSelectPrincipal(p.id)}
                            title={`Switch to ${p.name} (${p.roleTitle})`}
                          >
                            <div>{p.shortLabel.split(' ')[0]}</div>
                            <div className="text-[9px] text-zinc-500">
                              L{p.clearanceLevel}
                            </div>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle/70">
                    {roleMatrix.map((row) => {
                      const isRowSelected =
                        selectedChunk?.chunk.id === row.chunkId;
                      return (
                        <tr
                          key={row.chunkId}
                          onClick={() => {
                            onSelectChunk(row.chunkId);
                            setTab('forensics');
                          }}
                          className={cn(
                            'cursor-pointer transition-colors hover:bg-surface-2/70',
                            isRowSelected && 'bg-sky-500/10'
                          )}
                        >
                          <td className="px-2 py-2">
                            <div className="font-semibold text-zinc-200">
                              {row.chunkId}
                            </div>
                            <div className="text-[9px] text-zinc-500">
                              {row.classification}
                            </div>
                          </td>
                          {principals.map((p) => {
                            const v = row.verdicts[p.id];
                            const isActiveCol = p.id === activePrincipalId;
                            return (
                              <td
                                key={p.id}
                                title={`${p.shortLabel}: ${v.verdict} (${v.policyId}) — ${v.summary}`}
                                className={cn(
                                  'px-1.5 py-2 text-center',
                                  isActiveCol && 'bg-sky-500/5'
                                )}
                              >
                                {v.verdict === 'ALLOW' && (
                                  <span className="inline-flex h-5 w-5 items-center justify-center rounded border border-emerald-500/35 bg-emerald-500/15 text-emerald-300">
                                    <Check className="h-3 w-3" />
                                  </span>
                                )}
                                {v.verdict === 'REDACT' && (
                                  <span className="inline-flex h-5 w-5 items-center justify-center rounded border border-amber-500/40 bg-amber-500/15 text-amber-300">
                                    <EyeOff className="h-3 w-3" />
                                  </span>
                                )}
                                {v.verdict === 'DENY' && (
                                  <span className="inline-flex h-5 w-5 items-center justify-center rounded border border-rose-500/35 bg-rose-500/15 text-rose-300">
                                    <X className="h-3 w-3" />
                                  </span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-3 flex items-center justify-between font-mono text-[10px] text-zinc-500">
              <span className="flex items-center gap-1 text-emerald-400">
                <Check className="h-3 w-3" /> Allow
              </span>
              <span className="flex items-center gap-1 text-amber-400">
                <EyeOff className="h-3 w-3" /> Redact PII
              </span>
              <span className="flex items-center gap-1 text-rose-400">
                <X className="h-3 w-3" /> Deny
              </span>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
