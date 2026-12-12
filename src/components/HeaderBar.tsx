'use client';

import type { Principal, RetrievalStrategy } from '@/types/rag';
import { cn } from '@/lib/utils';
import { ShieldCheck, Filter, Layers, RotateCcw } from 'lucide-react';

interface HeaderBarProps {
  principals: Principal[];
  activePrincipalId: string;
  onSelectPrincipal: (id: string) => void;
  strategy: RetrievalStrategy;
  onChangeStrategy: (strategy: RetrievalStrategy) => void;
  hasOverrides: boolean;
  onResetAll: () => void;
}

const CLEARANCE_BADGE_STYLES: Record<number, string> = {
  1: 'bg-zinc-800 text-zinc-300 border-zinc-700',
  2: 'bg-sky-950/70 text-sky-300 border-sky-800/70',
  3: 'bg-amber-950/70 text-amber-300 border-amber-800/70',
  4: 'bg-rose-950/70 text-rose-300 border-rose-800/70',
};

export function HeaderBar({
  principals,
  activePrincipalId,
  onSelectPrincipal,
  strategy,
  onChangeStrategy,
  hasOverrides,
  onResetAll,
}: HeaderBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border-subtle bg-surface-0/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1680px] flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        {/* Brand & PDP Status */}
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-md border border-zinc-700/80 bg-surface-2 shadow-panel">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-semibold tracking-tight text-zinc-100">
                acl-rag-inspector
              </span>
              <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-400">
                PDP ACTIVE
              </span>
            </div>
            <span className="text-[11px] text-zinc-500">
              Enterprise RBAC/ABAC Retrieval &amp; Hybrid Search Workbench
            </span>
          </div>
        </div>

        {/* Live Role Switcher */}
        <nav
          aria-label="Enterprise Principal Role Switcher"
          className="flex flex-wrap items-center gap-1 rounded-lg border border-border-subtle bg-surface-1 p-1"
        >
          {principals.map((p) => {
            const active = p.id === activePrincipalId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPrincipal(p.id)}
                title={`${p.name} — ${p.roleTitle} (${p.department}, L${p.clearanceLevel}) [Key ${p.shortcutKey}]`}
                className={cn(
                  'group flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-all',
                  active
                    ? 'bg-surface-3 text-zinc-50 shadow-sm ring-1 ring-zinc-600/80'
                    : 'text-zinc-400 hover:bg-surface-2 hover:text-zinc-200'
                )}
              >
                <span className="hidden font-mono text-[10px] text-zinc-500 sm:inline">
                  {p.shortcutKey}
                </span>
                <span>{p.shortLabel}</span>
                <span
                  className={cn(
                    'rounded border px-1 py-0.2 font-mono text-[10px] leading-tight',
                    CLEARANCE_BADGE_STYLES[p.clearanceLevel]
                  )}
                >
                  L{p.clearanceLevel}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Retrieval Strategy Toggle + Reset */}
        <div className="flex items-center gap-2">
          <div
            className="flex items-center rounded-md border border-border-subtle bg-surface-1 p-0.5"
            title="Compare enterprise Pre-Filter security trimming vs. naive Post-Filter Top-K retrieval"
          >
            <button
              type="button"
              onClick={() => onChangeStrategy('pre-filter')}
              className={cn(
                'flex items-center gap-1.5 rounded px-2.5 py-1 font-mono text-[11px] transition-colors',
                strategy === 'pre-filter'
                  ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/40'
                  : 'text-zinc-400 hover:text-zinc-200'
              )}
            >
              <Filter className="h-3 w-3" />
              Pre-Filter
            </button>
            <button
              type="button"
              onClick={() => onChangeStrategy('post-filter')}
              className={cn(
                'flex items-center gap-1.5 rounded px-2.5 py-1 font-mono text-[11px] transition-colors',
                strategy === 'post-filter'
                  ? 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/40'
                  : 'text-zinc-400 hover:text-zinc-200'
              )}
            >
              <Layers className="h-3 w-3" />
              Post-Filter
            </button>
          </div>

          {hasOverrides && (
            <button
              type="button"
              onClick={onResetAll}
              className="flex items-center gap-1 rounded-md border border-zinc-700 bg-surface-2 px-2 py-1.5 font-mono text-[11px] text-zinc-300 hover:border-zinc-500 hover:text-white"
              title="Reset ABAC overrides and retrieval parameters"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
