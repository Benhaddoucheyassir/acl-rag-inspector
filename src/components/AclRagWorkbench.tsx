'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ENTERPRISE_PRINCIPALS, getPrincipalById } from '@/data/principals';
import { QUERY_PRESETS } from '@/data/presets';
import {
  DEFAULT_RETRIEVAL_CONFIG,
  runAclRetrievalPipeline,
} from '@/lib/engine/pipeline';
import { computeRoleAccessMatrix } from '@/lib/engine/policy';
import type {
  Principal,
  PrincipalAttributes,
  QueryPreset,
  RetrievalConfig,
} from '@/types/rag';
import { Search, Terminal, X } from 'lucide-react';
import { HeaderBar } from './HeaderBar';
import { ControlRail } from './ControlRail';
import { AnswerPanel } from './AnswerPanel';
import { ChunkList, type ChunkFilterTab } from './ChunkList';
import { InspectorDrawer } from './InspectorDrawer';

export function AclRagWorkbench() {
  const [activePrincipalId, setActivePrincipalId] = useState<string>(
    QUERY_PRESETS[0].recommendedRoleId ?? ENTERPRISE_PRINCIPALS[0].id
  );
  const [attributeOverrides, setAttributeOverrides] = useState<
    Partial<PrincipalAttributes>
  >({});
  const [query, setQuery] = useState<string>(QUERY_PRESETS[0].query);
  const [config, setConfig] = useState<RetrievalConfig>(
    DEFAULT_RETRIEVAL_CONFIG
  );
  const [filterTab, setFilterTab] = useState<ChunkFilterTab>('ALL');
  const [selectedChunkId, setSelectedChunkId] = useState<string | null>(null);

  const queryInputRef = useRef<HTMLInputElement>(null);

  const activePrincipal: Principal = useMemo(() => {
    const base = getPrincipalById(activePrincipalId);
    return {
      ...base,
      attributes: {
        ...base.attributes,
        ...attributeOverrides,
      },
    };
  }, [activePrincipalId, attributeOverrides]);

  const result = useMemo(
    () => runAclRetrievalPipeline(query, activePrincipal, config),
    [query, activePrincipal, config]
  );

  // Build role access matrix for top 8 evaluated chunks
  const roleMatrix = useMemo(() => {
    const topChunks = result.evaluatedChunks.slice(0, 8).map((c) => c.chunk);
    return computeRoleAccessMatrix(topChunks, ENTERPRISE_PRINCIPALS);
  }, [result.evaluatedChunks]);

  // Keep selected chunk synchronized with evaluated candidates
  const resolvedSelectedChunk = useMemo(() => {
    if (selectedChunkId) {
      const found = result.evaluatedChunks.find(
        (c) => c.chunk.id === selectedChunkId
      );
      if (found) return found;
    }
    return result.evaluatedChunks[0] ?? null;
  }, [result.evaluatedChunks, selectedChunkId]);

  // Global keyboard shortcuts: 1-5 switch roles, "/" focuses search input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInputFocused =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;

      if (e.key === '/' && !isInputFocused) {
        e.preventDefault();
        queryInputRef.current?.focus();
        queryInputRef.current?.select();
        return;
      }

      if (!isInputFocused && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const matched = ENTERPRISE_PRINCIPALS.find(
          (p) => p.shortcutKey === e.key
        );
        if (matched) {
          e.preventDefault();
          setActivePrincipalId(matched.id);
          setAttributeOverrides({});
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelectPrincipal = (id: string) => {
    setActivePrincipalId(id);
    setAttributeOverrides({});
  };

  const handleToggleAttribute = (key: keyof PrincipalAttributes) => {
    setAttributeOverrides((prev) => {
      const baseValue = getPrincipalById(activePrincipalId).attributes[key];
      const currentValue = key in prev ? prev[key] : baseValue;
      const nextValue = !currentValue;

      if (nextValue === baseValue) {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      }
      return { ...prev, [key]: nextValue };
    });
  };

  const handleUpdateConfig = (partial: Partial<RetrievalConfig>) => {
    setConfig((prev) => ({ ...prev, ...partial }));
  };

  const handleSelectPreset = (preset: QueryPreset) => {
    setQuery(preset.query);
    if (preset.recommendedRoleId) {
      setActivePrincipalId(preset.recommendedRoleId);
      setAttributeOverrides({});
    }
    setFilterTab('ALL');
    setSelectedChunkId(null);
  };

  const handleSelectCitation = (chunkId: string) => {
    setSelectedChunkId(chunkId);
    setFilterTab('ALL');
    const el = document.getElementById(`chunk-card-${chunkId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const hasOverrides =
    Object.keys(attributeOverrides).length > 0 ||
    config.alpha !== DEFAULT_RETRIEVAL_CONFIG.alpha ||
    config.topK !== DEFAULT_RETRIEVAL_CONFIG.topK ||
    config.fusionMethod !== DEFAULT_RETRIEVAL_CONFIG.fusionMethod ||
    config.strategy !== DEFAULT_RETRIEVAL_CONFIG.strategy;

  const handleResetAll = () => {
    setAttributeOverrides({});
    setConfig(DEFAULT_RETRIEVAL_CONFIG);
    setFilterTab('ALL');
  };

  return (
    <div className="min-h-screen bg-surface-0 text-zinc-100">
      <HeaderBar
        principals={ENTERPRISE_PRINCIPALS}
        activePrincipalId={activePrincipalId}
        onSelectPrincipal={handleSelectPrincipal}
        strategy={config.strategy}
        onChangeStrategy={(strategy) => handleUpdateConfig({ strategy })}
        hasOverrides={hasOverrides}
        onResetAll={handleResetAll}
      />

      <main className="mx-auto grid max-w-[1680px] grid-cols-1 gap-4 px-4 py-4 lg:grid-cols-[296px_minmax(0,1fr)_372px]">
        {/* Left Control & Telemetry Rail */}
        <ControlRail
          principal={activePrincipal}
          attributeOverrides={attributeOverrides}
          onToggleAttribute={handleToggleAttribute}
          config={config}
          onUpdateConfig={handleUpdateConfig}
          presets={QUERY_PRESETS}
          activeQuery={query}
          onSelectPreset={handleSelectPreset}
          telemetry={result.telemetry}
        />

        {/* Center Query, Grounded Synthesis & Chunk Inspector */}
        <div className="flex min-w-0 flex-col gap-3.5">
          {/* Interactive Query Bar */}
          <div className="rounded-lg border border-border-subtle bg-surface-1 p-3 shadow-panel focus-within:border-sky-500/60 focus-within:ring-1 focus-within:ring-sky-500/20">
            <div className="flex items-center gap-2.5">
              <Search className="h-4 w-4 shrink-0 text-zinc-400" />
              <input
                ref={queryInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Query financial/insurance governance policies (e.g. Solvency II SCR, DORA RTO, SIU fraud, Project Helios)..."
                aria-label="Enterprise RAG Query Input"
                className="w-full bg-transparent text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none"
              />
              {query.length > 0 && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear query"
                  className="rounded p-1 text-zinc-500 hover:bg-surface-2 hover:text-zinc-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              <kbd className="hidden rounded border border-zinc-700 bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400 sm:inline-block">
                /
              </kbd>
            </div>

            {/* Active Query Token Strip */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle/80 pt-2">
              <div className="flex flex-wrap items-center gap-1 font-mono text-[10px]">
                <span className="mr-1 inline-flex items-center gap-1 text-zinc-500">
                  <Terminal className="h-3 w-3" />
                  TOKENS:
                </span>
                {result.queryTokens.length === 0 ? (
                  <span className="text-zinc-600">none</span>
                ) : (
                  result.queryTokens.slice(0, 12).map((tok) => (
                    <span
                      key={tok}
                      className="rounded border border-border-subtle bg-surface-2 px-1.5 py-0.2 text-zinc-300"
                    >
                      {tok}
                    </span>
                  ))
                )}
              </div>
              <span className="font-mono text-[10px] text-zinc-500">
                Keys <strong className="text-zinc-300">1–5</strong> switch roles
                live · Zero API keys required
              </span>
            </div>
          </div>

          {/* Grounded Synthesis & Inline Citations */}
          <AnswerPanel
            answer={result.answer}
            activeChunkId={resolvedSelectedChunk?.chunk.id ?? null}
            onSelectCitation={handleSelectCitation}
          />

          {/* Chunk-Level Retrieval & ACL List */}
          <ChunkList
            chunks={result.evaluatedChunks}
            citations={result.answer.citations}
            filterTab={filterTab}
            onChangeFilterTab={setFilterTab}
            selectedChunkId={resolvedSelectedChunk?.chunk.id ?? null}
            onSelectChunk={(id) => setSelectedChunkId(id)}
          />
        </div>

        {/* Right Forensic Drawer & Cross-Role Matrix */}
        <InspectorDrawer
          selectedChunk={resolvedSelectedChunk}
          principals={ENTERPRISE_PRINCIPALS}
          activePrincipalId={activePrincipalId}
          onSelectPrincipal={handleSelectPrincipal}
          onSelectChunk={(id) => setSelectedChunkId(id)}
          roleMatrix={roleMatrix}
        />
      </main>
    </div>
  );
}
