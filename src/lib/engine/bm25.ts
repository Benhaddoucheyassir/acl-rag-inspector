import type { CorpusChunk, TermMatch } from '@/types/rag';
import { tokenize } from './tokenizer';

export interface Bm25DocumentStats {
  chunkId: string;
  length: number;
  termFreqs: Map<string, number>;
}

export interface Bm25Index {
  corpusSize: number;
  avgDocLength: number;
  docFreqs: Map<string, number>;
  docs: Map<string, Bm25DocumentStats>;
}

export interface Bm25ScoreResult {
  chunkId: string;
  rawScore: number;
  matchedTerms: TermMatch[];
}

const DEFAULT_K1 = 1.5;
const DEFAULT_B = 0.75;

export function buildBm25Index(corpus: CorpusChunk[]): Bm25Index {
  const docFreqs = new Map<string, number>();
  const docs = new Map<string, Bm25DocumentStats>();
  let totalLength = 0;

  for (const chunk of corpus) {
    // Weight title, section, and domain tags lightly by including them in the lexical representation
    const fullText = [
      chunk.docId,
      chunk.docTitle,
      chunk.section,
      chunk.domainTags.join(' '),
      chunk.content,
    ].join(' ');

    const tokens = tokenize(fullText);
    const termFreqs = new Map<string, number>();
    for (const token of tokens) {
      termFreqs.set(token, (termFreqs.get(token) ?? 0) + 1);
    }

    for (const uniqueTerm of termFreqs.keys()) {
      docFreqs.set(uniqueTerm, (docFreqs.get(uniqueTerm) ?? 0) + 1);
    }

    totalLength += tokens.length;
    docs.set(chunk.id, {
      chunkId: chunk.id,
      length: tokens.length,
      termFreqs,
    });
  }

  return {
    corpusSize: corpus.length,
    avgDocLength: corpus.length > 0 ? totalLength / corpus.length : 1,
    docFreqs,
    docs,
  };
}

export function scoreBm25(
  query: string,
  index: Bm25Index,
  k1 = DEFAULT_K1,
  b = DEFAULT_B
): Map<string, Bm25ScoreResult> {
  const queryTokens = Array.from(new Set(tokenize(query)));
  const results = new Map<string, Bm25ScoreResult>();

  for (const [chunkId, doc] of index.docs.entries()) {
    let rawScore = 0;
    const matchedTerms: TermMatch[] = [];

    for (const term of queryTokens) {
      const tf = doc.termFreqs.get(term) ?? 0;
      if (tf === 0) continue;

      const df = index.docFreqs.get(term) ?? 0;
      const idf = Math.log(1 + (index.corpusSize - df + 0.5) / (df + 0.5));
      const numerator = tf * (k1 + 1);
      const denominator =
        tf + k1 * (1 - b + b * (doc.length / Math.max(index.avgDocLength, 1)));
      const contribution = idf * (numerator / denominator);

      rawScore += contribution;
      matchedTerms.push({
        term,
        tf,
        idf: Number(idf.toFixed(3)),
        contribution: Number(contribution.toFixed(3)),
      });
    }

    matchedTerms.sort((aTerm, bTerm) => bTerm.contribution - aTerm.contribution);

    results.set(chunkId, {
      chunkId,
      rawScore: Number(rawScore.toFixed(4)),
      matchedTerms,
    });
  }

  return results;
}
