'use client';

import type {
  FusionMethod,
  PipelineTelemetry,
  Principal,
  PrincipalAttributes,
  QueryPreset,
  RetrievalConfig,
} from '@/types/rag';
import { cn } from '@/lib/utils';
import {
  UserCheck,
  Sliders,
  Sparkles,
  Activity,
  AlertTriangle,
  ShieldAlert,
  Lock,
} from 'lucide-react';

interface ControlRailProps {
  principal: Principal;
  attributeOverrides: Partial<PrincipalAttributes>;
  onToggleAttribute: (key: keyof PrincipalAttributes) => void;
  config: RetrievalConfig;
  onUpdateConfig: (partial: Partial<RetrievalConfig>) => void;
  presets: QueryPreset[];
  activeQuery: string;
  onSelectPreset: (preset: QueryPreset) => void;
  telemetry: PipelineTelemetry;
}

export function ControlRail({
  principal,
  attributeOverrides,
  onToggleAttribute,
  config,
  onUpdateConfig,
  presets,
  activeQuery,
  onSelectPreset,
  telemetry,
}: ControlRailProps) {
  const semanticPct = Math.round(config.alpha * 100);
  const bm25Pct = 100 - semanticPct;

  const toggleItems: Array<{
    key: keyof PrincipalAttributes;
    label: string;
    hint: string;
  }> = [
    {
      key: 'piiMasked',
      label: 'pii_masked',
      hint: 'Redact policyholder names, IBANs & plates',
    },
    {
      key: 'mnaCleared',
      label: 'mna_cleared',
      hint: 'MAR insider wall-crossing claim',
    },
    {
      key: 'auditOverride',
      label: 'audit_override',
      hint: 'DPO dept bypass (cannot override MNPI)',
    },
  ];

  return (
    <aside className="flex flex-col gap-3">
      {/* Principal Identity & Live ABAC Simulator */}
      <section className="rounded-lg border border-border-subtle bg-surface-1 p-3.5 shadow-panel">
        <div className="mb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            <UserCheck className="h-3.5 w-3.5 text-zinc-400" />
            Active Principal
          </div>
          <span className="rounded border border-zinc-700 bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
            {principal.region}
          </span>
        </div>

        <div className="mb-2">
          <div className="text-sm font-semibold text-zinc-100">
            {principal.name}
          </div>
          <div className="text-xs text-zinc-400">
            {principal.roleTitle} ·{' '}
            <span className="text-zinc-300">{principal.department}</span>
          </div>
        </div>

        <p className="mb-3 text-[11px] leading-relaxed text-zinc-500">
          {principal.description}
        </p>

        {principal.scopedDossiers.length > 0 && (
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] text-zinc-500">GRANTS:</span>
            {principal.scopedDossiers.map((d) => (
              <span
                key={d}
                className="rounded border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 font-mono text-[10px] text-sky-300"
              >
                {d}
              </span>
            ))}
          </div>
        )}

        {/* Live ABAC Claim What-If Toggles */}
        <div className="border-t border-border-subtle pt-2.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Live ABAC Claims (What-If)
            </span>
            {Object.keys(attributeOverrides).length > 0 && (
              <span className="font-mono text-[10px] text-amber-400">
                MODIFIED
              </span>
            )}
          </div>
          <div className="space-y-1.5">
            {toggleItems.map((item) => {
              const active = principal.attributes[item.key];
              const isOverridden = item.key in attributeOverrides;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onToggleAttribute(item.key)}
                  title={item.hint}
                  className={cn(
                    'flex w-full items-center justify-between rounded border px-2 py-1.5 text-left transition-colors',
                    isOverridden
                      ? 'border-amber-500/40 bg-amber-500/5'
                      : 'border-border-subtle bg-surface-2/60 hover:border-zinc-700'
                  )}
                >
                  <div className="min-w-0 pr-2">
                    <div className="font-mono text-[11px] text-zinc-200">
                      {item.label}
                    </div>
                    <div className="truncate text-[10px] text-zinc-500">
                      {item.hint}
                    </div>
                  </div>
                  <span
                    className={cn(
                      'shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold',
                      active
                        ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30'
                        : 'bg-zinc-800 text-zinc-500 ring-1 ring-zinc-700'
                    )}
                  >
                    {active ? 'TRUE' : 'FALSE'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Hybrid Retrieval Scoring Controls */}
      <section className="rounded-lg border border-border-subtle bg-surface-1 p-3.5 shadow-panel">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            <Sliders className="h-3.5 w-3.5" />
            Hybrid Scoring
          </div>
          <span className="font-mono text-[11px] text-zinc-300">
            α = {config.alpha.toFixed(2)}
          </span>
        </div>

        {/* Fusion method */}
        <div className="mb-3 grid grid-cols-2 gap-1 rounded-md border border-border-subtle bg-surface-0 p-0.5">
          {(['weighted', 'rrf'] as FusionMethod[]).map((method) => (
            <button
              key={method}
              type="button"
              onClick={() => onUpdateConfig({ fusionMethod: method })}
              className={cn(
                'rounded py-1 font-mono text-[11px] transition-colors',
                config.fusionMethod === method
                  ? 'bg-surface-3 text-zinc-100 shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-300'
              )}
            >
              {method === 'weighted' ? 'Linear Fusion' : 'RRF (k=20)'}
            </button>
          ))}
        </div>

        {/* Alpha Slider */}
        <div className="mb-3">
          <div className="mb-1.5 flex items-center justify-between font-mono text-[10px]">
            <span className="text-teal-400">BM25 {bm25Pct}%</span>
            <span className="text-sky-400">SEMANTIC {semanticPct}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={config.alpha}
            onChange={(e) =>
              onUpdateConfig({ alpha: parseFloat(e.target.value) })
            }
            aria-label="Hybrid Semantic vs BM25 Weight"
            className="telemetry-slider w-full"
          />
          <div className="mt-1.5 flex h-1.5 w-full overflow-hidden rounded-full bg-surface-3">
            <div
              className="bg-teal-400/80 transition-all duration-150"
              style={{ width: `${bm25Pct}%` }}
            />
            <div
              className="bg-sky-400/80 transition-all duration-150"
              style={{ width: `${semanticPct}%` }}
            />
          </div>
        </div>

        {/* Top-K selector */}
        <div className="flex items-center justify-between border-t border-border-subtle pt-2.5">
          <span className="font-mono text-[11px] text-zinc-400">
            Context Top-K
          </span>
          <div className="flex items-center gap-1">
            {[3, 5, 8].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => onUpdateConfig({ topK: k })}
                className={cn(
                  'h-6 w-7 rounded font-mono text-[11px] transition-colors',
                  config.topK === k
                    ? 'bg-zinc-100 font-semibold text-zinc-950'
                    : 'border border-border-subtle bg-surface-2 text-zinc-400 hover:text-zinc-200'
                )}
              >
                {k}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Curated Governance Benchmark Queries */}
      <section className="rounded-lg border border-border-subtle bg-surface-1 p-3.5 shadow-panel">
        <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
          <Sparkles className="h-3.5 w-3.5" />
          Governance Scenarios
        </div>
        <div className="space-y-1.5">
          {presets.map((preset) => {
            const isSelected = activeQuery.trim() === preset.query.trim();
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset)}
                className={cn(
                  'w-full rounded-md border p-2 text-left transition-all',
                  isSelected
                    ? 'border-sky-500/50 bg-sky-500/10'
                    : 'border-border-subtle bg-surface-2/50 hover:border-zinc-700 hover:bg-surface-2'
                )}
              >
                <div className="mb-0.5 flex items-center justify-between gap-1.5">
                  <span className="truncate text-xs font-medium text-zinc-200">
                    {preset.label}
                  </span>
                  <span className="shrink-0 rounded bg-surface-3 px-1.5 py-0.5 font-mono text-[9px] text-zinc-400">
                    {preset.tag}
                  </span>
                </div>
                <p className="line-clamp-2 text-[11px] leading-snug text-zinc-500">
                  {preset.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Pipeline Audit Telemetry */}
      <section className="rounded-lg border border-border-subtle bg-surface-1 p-3.5 shadow-panel">
        <div className="mb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            <Activity className="h-3.5 w-3.5" />
            Pipeline Telemetry
          </div>
          <span className="font-mono text-[10px] text-zinc-400">
            {telemetry.totalMs.toFixed(1)} ms
          </span>
        </div>

        {/* Verdict Counters */}
        <div className="mb-3 grid grid-cols-3 gap-1.5">
          <div className="rounded border border-emerald-500/20 bg-emerald-500/5 p-2 text-center">
            <div className="font-mono text-base font-semibold text-emerald-400">
              {telemetry.allowedCount}
            </div>
            <div className="font-mono text-[9px] uppercase text-emerald-500/80">
              Allow
            </div>
          </div>
          <div className="rounded border border-amber-500/20 bg-amber-500/5 p-2 text-center">
            <div className="font-mono text-base font-semibold text-amber-400">
              {telemetry.redactedCount}
            </div>
            <div className="font-mono text-[9px] uppercase text-amber-500/80">
              Redact
            </div>
          </div>
          <div className="rounded border border-rose-500/20 bg-rose-500/5 p-2 text-center">
            <div className="font-mono text-base font-semibold text-rose-400">
              {telemetry.deniedCount}
            </div>
            <div className="font-mono text-[9px] uppercase text-rose-500/80">
              Deny
            </div>
          </div>
        </div>

        {/* Pre vs Post Filter Recall Diagnostic */}
        <div
          className={cn(
            'mb-3 rounded-md border p-2.5',
            telemetry.recallDropPct > 0
              ? 'border-amber-500/30 bg-amber-500/5'
              : 'border-border-subtle bg-surface-2/50'
          )}
        >
          <div className="mb-1 flex items-center justify-between">
            <span className="flex items-center gap-1 font-mono text-[10px] font-medium uppercase text-zinc-300">
              {telemetry.recallDropPct > 0 ? (
                <AlertTriangle className="h-3 w-3 text-amber-400" />
              ) : (
                <Lock className="h-3 w-3 text-emerald-400" />
              )}
              Pre vs Post-Filter Recall
            </span>
            {telemetry.recallDropPct > 0 && (
              <span className="font-mono text-[10px] font-semibold text-amber-400">
                -{telemetry.recallDropPct}% DROP
              </span>
            )}
          </div>
          <div className="flex items-center justify-between font-mono text-[11px] text-zinc-400">
            <span>Pre-Filter: {telemetry.preFilterContextCount}/{config.topK}</span>
            <span>Post-Filter: {telemetry.postFilterContextCount}/{config.topK}</span>
          </div>
          {telemetry.recallDropPct > 0 && (
            <p className="mt-1 text-[10px] leading-snug text-zinc-500">
              Naive post-filtering wastes Top-K slots on denied chunks. Switch
              strategy in header to observe context starvation.
            </p>
          )}
        </div>

        {/* Stage Timings */}
        <div className="space-y-1 font-mono text-[10px] text-zinc-500">
          <div className="flex justify-between">
            <span>BM25 Lexical ({telemetry.corpusSize} chunks)</span>
            <span className="text-zinc-300">{telemetry.bm25Ms.toFixed(2)} ms</span>
          </div>
          <div className="flex justify-between">
            <span>Dense 64-d Cosine</span>
            <span className="text-zinc-300">{telemetry.semanticMs.toFixed(2)} ms</span>
          </div>
          <div className="flex justify-between">
            <span>RBAC/ABAC PDP Eval</span>
            <span className="text-zinc-300">{telemetry.aclEvalMs.toFixed(2)} ms</span>
          </div>
          <div className="flex justify-between">
            <span>Citation Verification</span>
            <span className="text-zinc-300">{telemetry.synthesisMs.toFixed(2)} ms</span>
          </div>
        </div>

        {telemetry.deniedCount > 0 && (
          <div className="mt-2.5 flex items-center gap-1.5 border-t border-border-subtle pt-2 font-mono text-[10px] text-zinc-400">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            <span>Zero-leakage gate active across {telemetry.candidateCount} candidates</span>
          </div>
        )}
      </section>
    </aside>
  );
}
