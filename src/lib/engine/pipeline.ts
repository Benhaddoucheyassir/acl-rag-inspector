import { GOVERNANCE_CORPUS } from '@/data/corpus';
import type {
  CorpusChunk,
  Principal,
  RetrievalConfig,
  RetrievalRunResult,
} from '@/types/rag';
import {
  createHybridIndex,
  runHybridScoring,
  type HybridSearchIndex,
} from './hybrid';
import { applyRetrievalStrategy } from './policy';
import { synthesizeGroundedAnswer } from './synthesizer';
import { tokenize } from './tokenizer';

export const DEFAULT_RETRIEVAL_CONFIG: RetrievalConfig = {
  alpha: 0.55,
  topK: 5,
  fusionMethod: 'weighted',
  strategy: 'pre-filter',
  minScoreThreshold: 0.14,
};

let cachedDefaultIndex: HybridSearchIndex | null = null;

export function getDefaultHybridIndex(): HybridSearchIndex {
  if (!cachedDefaultIndex) {
    cachedDefaultIndex = createHybridIndex(GOVERNANCE_CORPUS);
  }
  return cachedDefaultIndex;
}

export function runAclRetrievalPipeline(
  query: string,
  principal: Principal,
  config: RetrievalConfig = DEFAULT_RETRIEVAL_CONFIG,
  customCorpus?: CorpusChunk[]
): RetrievalRunResult {
  const index = customCorpus
    ? createHybridIndex(customCorpus)
    : getDefaultHybridIndex();

  const tTok0 = performance.now();
  const queryTokens = Array.from(new Set(tokenize(query)));
  const tTok1 = performance.now();
  const tokenizeMs = Number((tTok1 - tTok0).toFixed(2));

  const { ranked, bm25Ms, semanticMs } = runHybridScoring(
    query,
    index,
    config.alpha,
    config.fusionMethod
  );

  const {
    evaluatedChunks,
    contextChunks,
    preFilterContextCount,
    postFilterContextCount,
    aclEvalMs,
  } = applyRetrievalStrategy(
    ranked,
    principal,
    config.topK,
    config.strategy,
    config.minScoreThreshold
  );

  const { answer, synthesisMs } = synthesizeGroundedAnswer(
    query,
    principal,
    evaluatedChunks,
    contextChunks
  );

  const allowedCount = evaluatedChunks.filter(
    (c) => c.acl.verdict === 'ALLOW'
  ).length;
  const redactedCount = evaluatedChunks.filter(
    (c) => c.acl.verdict === 'REDACT'
  ).length;
  const deniedCount = evaluatedChunks.filter(
    (c) => c.acl.verdict === 'DENY'
  ).length;

  const recallDropPct =
    preFilterContextCount > 0
      ? Math.round(
          ((preFilterContextCount - postFilterContextCount) /
            preFilterContextCount) *
            100
        )
      : 0;

  const totalMs = Number(
    (tokenizeMs + bm25Ms + semanticMs + aclEvalMs + synthesisMs).toFixed(2)
  );

  return {
    query,
    queryTokens,
    principal,
    config,
    evaluatedChunks,
    contextChunks,
    answer,
    telemetry: {
      tokenizeMs,
      bm25Ms,
      semanticMs,
      aclEvalMs,
      synthesisMs,
      totalMs,
      corpusSize: index.corpus.length,
      candidateCount: evaluatedChunks.length,
      allowedCount,
      redactedCount,
      deniedCount,
      preFilterContextCount,
      postFilterContextCount,
      recallDropPct,
    },
  };
}
