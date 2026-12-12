import type { CorpusChunk, FusionMethod, ScoreBreakdown } from '@/types/rag';
import { buildBm25Index, scoreBm25, type Bm25Index } from './bm25';
import {
  buildSemanticIndex,
  scoreSemantic,
  type SemanticIndex,
} from './semantic';

export interface HybridSearchIndex {
  corpus: CorpusChunk[];
  bm25: Bm25Index;
  semantic: SemanticIndex;
}

export function createHybridIndex(corpus: CorpusChunk[]): HybridSearchIndex {
  return {
    corpus,
    bm25: buildBm25Index(corpus),
    semantic: buildSemanticIndex(corpus),
  };
}

export interface RankedHybridChunk {
  chunk: CorpusChunk;
  scores: ScoreBreakdown;
}

const RRF_K = 20;

export function runHybridScoring(
  query: string,
  index: HybridSearchIndex,
  alpha: number,
  fusionMethod: FusionMethod
): {
  ranked: RankedHybridChunk[];
  bm25Ms: number;
  semanticMs: number;
} {
  const clampedAlpha = Math.max(0, Math.min(1, alpha));

  const t0 = performance.now();
  const bm25Scores = scoreBm25(query, index.bm25);
  const t1 = performance.now();
  const semanticScores = scoreSemantic(query, index.semantic);
  const t2 = performance.now();

  let maxBm25 = 0;
  let maxSemantic = 0;
  for (const chunk of index.corpus) {
    const b = bm25Scores.get(chunk.id)?.rawScore ?? 0;
    const s = semanticScores.get(chunk.id)?.cosine ?? 0;
    if (b > maxBm25) maxBm25 = b;
    if (s > maxSemantic) maxSemantic = s;
  }

  // Compute ranks for BM25 and Semantic independently
  const bm25Order = [...index.corpus].sort((a, b) => {
    const diff =
      (bm25Scores.get(b.id)?.rawScore ?? 0) -
      (bm25Scores.get(a.id)?.rawScore ?? 0);
    return diff !== 0 ? diff : a.id.localeCompare(b.id);
  });
  const semanticOrder = [...index.corpus].sort((a, b) => {
    const diff =
      (semanticScores.get(b.id)?.cosine ?? 0) -
      (semanticScores.get(a.id)?.cosine ?? 0);
    return diff !== 0 ? diff : a.id.localeCompare(b.id);
  });

  const bm25RankMap = new Map<string, number>();
  const semanticRankMap = new Map<string, number>();
  bm25Order.forEach((c, idx) => bm25RankMap.set(c.id, idx + 1));
  semanticOrder.forEach((c, idx) => semanticRankMap.set(c.id, idx + 1));

  // Max theoretical RRF for normalization when fusionMethod === 'rrf'
  const maxRrf = 1 / (RRF_K + 1);

  const prelim = index.corpus.map((chunk) => {
    const bRes = bm25Scores.get(chunk.id);
    const sRes = semanticScores.get(chunk.id);

    const bm25Raw = bRes?.rawScore ?? 0;
    const semanticCosine = sRes?.cosine ?? 0;

    const bm25Norm = maxBm25 > 0 ? bm25Raw / maxBm25 : 0;
    const semanticNorm = maxSemantic > 0 ? semanticCosine / maxSemantic : 0;

    const bm25Rank = bm25RankMap.get(chunk.id) ?? index.corpus.length;
    const semanticRank = semanticRankMap.get(chunk.id) ?? index.corpus.length;

    let hybridScore = 0;
    if (bm25Raw === 0 && semanticCosine < 0.02) {
      hybridScore = 0;
    } else if (fusionMethod === 'rrf') {
      const rrfBm25 = bm25Raw > 0 ? 1 / (RRF_K + bm25Rank) : 0;
      const rrfSem = semanticCosine > 0.02 ? 1 / (RRF_K + semanticRank) : 0;
      const rawRrf = (1 - clampedAlpha) * rrfBm25 + clampedAlpha * rrfSem;
      hybridScore = Math.min(1, rawRrf / maxRrf);
    } else {
      hybridScore =
        (1 - clampedAlpha) * bm25Norm + clampedAlpha * semanticNorm;
    }

    return {
      chunk,
      scores: {
        bm25Raw: Number(bm25Raw.toFixed(3)),
        bm25Norm: Number(bm25Norm.toFixed(4)),
        bm25Rank,
        semanticCosine: Number(semanticCosine.toFixed(4)),
        semanticNorm: Number(semanticNorm.toFixed(4)),
        semanticRank,
        hybridScore: Number(hybridScore.toFixed(4)),
        hybridRank: 0,
        matchedTerms: bRes?.matchedTerms ?? [],
        activatedConcepts: sRes?.activatedConcepts ?? [],
      },
    };
  });

  prelim.sort((a, b) => {
    const diff = b.scores.hybridScore - a.scores.hybridScore;
    if (diff !== 0) return diff;
    return b.scores.semanticCosine - a.scores.semanticCosine;
  });

  prelim.forEach((item, idx) => {
    item.scores.hybridRank = idx + 1;
  });

  return {
    ranked: prelim,
    bm25Ms: Number((t1 - t0).toFixed(2)),
    semanticMs: Number((t2 - t1).toFixed(2)),
  };
}
