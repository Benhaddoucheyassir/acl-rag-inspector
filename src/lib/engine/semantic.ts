import type { ConceptActivation, CorpusChunk } from '@/types/rag';
import { extractCharTrigrams, normalizeText, tokenize } from './tokenizer';

interface ConceptAxis {
  name: string;
  keywords: Array<{ term: string; weight: number }>;
}

const CONCEPT_AXES: ConceptAxis[] = [
  {
    name: 'Catastrophe & Claims Payouts',
    keywords: [
      { term: 'claim', weight: 1.3 },
      { term: 'catastrophe', weight: 1.5 },
      { term: 'catnat', weight: 1.6 },
      { term: 'flood', weight: 1.4 },
      { term: 'hail', weight: 1.2 },
      { term: 'threshold', weight: 1.3 },
      { term: 'payout', weight: 1.3 },
      { term: 'stp', weight: 1.5 },
      { term: 'adjuster', weight: 1.4 },
      { term: 'disburse', weight: 1.2 },
      { term: 'bodily', weight: 1.1 },
      { term: 'motor', weight: 1.1 },
      { term: 'damage', weight: 1.0 },
    ],
  },
  {
    name: 'Actuarial Reserving & IBNR',
    keywords: [
      { term: 'ibnr', weight: 1.9 },
      { term: 'reserve', weight: 1.6 },
      { term: 'reserving', weight: 1.6 },
      { term: 'actuarial', weight: 1.5 },
      { term: 'buffer', weight: 1.4 },
      { term: 'inflation', weight: 1.2 },
      { term: 'ulae', weight: 1.5 },
      { term: 'severity', weight: 1.2 },
      { term: 'adverse', weight: 1.1 },
      { term: 'provision', weight: 1.2 },
      { term: 'incurred', weight: 1.2 },
    ],
  },
  {
    name: 'Solvency II & Capital Adequacy',
    keywords: [
      { term: 'solvency', weight: 1.8 },
      { term: 'solvency-ii', weight: 1.9 },
      { term: 'scr', weight: 1.9 },
      { term: 'mcr', weight: 1.6 },
      { term: 'sfcr', weight: 1.7 },
      { term: 'capital', weight: 1.5 },
      { term: 'adequacy', weight: 1.4 },
      { term: 'coverage', weight: 1.1 },
      { term: 'eiopa', weight: 1.6 },
      { term: 'yield', weight: 1.2 },
      { term: 'windstorm', weight: 1.4 },
      { term: 'stress', weight: 1.3 },
      { term: 'shock', weight: 1.3 },
      { term: 'orsa', weight: 1.5 },
      { term: 'tier1', weight: 1.2 },
      { term: 'equity', weight: 1.1 },
    ],
  },
  {
    name: 'Reinsurance & XoL Treaties',
    keywords: [
      { term: 'reinsurance', weight: 1.9 },
      { term: 'reinsurer', weight: 1.7 },
      { term: 'xol', weight: 1.9 },
      { term: 'treaty', weight: 1.7 },
      { term: 'retention', weight: 1.6 },
      { term: 'attachment', weight: 1.5 },
      { term: 'layer', weight: 1.3 },
      { term: 'collateral', weight: 1.3 },
      { term: 'counterparty', weight: 1.4 },
      { term: 'ceded', weight: 1.4 },
      { term: 'occurrence', weight: 1.2 },
    ],
  },
  {
    name: 'SIU Fraud & Investigations',
    keywords: [
      { term: 'siu', weight: 1.9 },
      { term: 'fraud', weight: 1.8 },
      { term: 'escalat', weight: 1.4 },
      { term: 'collision', weight: 1.6 },
      { term: 'staged', weight: 1.6 },
      { term: 'rhone', weight: 1.8 },
      { term: 'ring', weight: 1.4 },
      { term: 'suspect', weight: 1.5 },
      { term: 'anomaly', weight: 1.3 },
      { term: 'investigat', weight: 1.4 },
      { term: 'whiplash', weight: 1.3 },
      { term: 'freeze', weight: 1.5 },
      { term: 'hold', weight: 1.2 },
      { term: 'criminal', weight: 1.4 },
    ],
  },
  {
    name: 'DORA & Operational Resilience',
    keywords: [
      { term: 'dora', weight: 1.9 },
      { term: 'rto', weight: 1.8 },
      { term: 'rpo', weight: 1.8 },
      { term: 'resilience', weight: 1.7 },
      { term: 'ict', weight: 1.6 },
      { term: 'recovery', weight: 1.4 },
      { term: 'failover', weight: 1.5 },
      { term: 'outage', weight: 1.3 },
      { term: 'availability', weight: 1.2 },
      { term: 'incident', weight: 1.4 },
      { term: 'sla', weight: 1.3 },
      { term: 'continuity', weight: 1.3 },
    ],
  },
  {
    name: 'Cloud Vendor & ICT Concentration',
    keywords: [
      { term: 'vendor', weight: 1.7 },
      { term: 'cloud', weight: 1.6 },
      { term: 'hyperscaler', weight: 1.7 },
      { term: 'concentration', weight: 1.7 },
      { term: 'ctpp', weight: 1.7 },
      { term: 'exit', weight: 1.5 },
      { term: 'portability', weight: 1.5 },
      { term: 'third', weight: 1.0 },
      { term: 'provider', weight: 1.3 },
      { term: 'termination', weight: 1.3 },
    ],
  },
  {
    name: 'Cyber Underwriting & Controls',
    keywords: [
      { term: 'cyber', weight: 1.9 },
      { term: 'ransomware', weight: 1.9 },
      { term: 'mfa', weight: 1.8 },
      { term: 'edr', weight: 1.7 },
      { term: 'backup', weight: 1.5 },
      { term: 'underwrit', weight: 1.6 },
      { term: 'extortion', weight: 1.5 },
      { term: 'soc2', weight: 1.5 },
      { term: '27001', weight: 1.4 },
      { term: 'security', weight: 1.1 },
      { term: 'control', weight: 1.1 },
    ],
  },
  {
    name: 'Commercial Fleet & Pricing Margins',
    keywords: [
      { term: 'fleet', weight: 1.8 },
      { term: 'pricing', weight: 1.6 },
      { term: 'loss', weight: 1.2 },
      { term: 'ratio', weight: 1.4 },
      { term: 'combined', weight: 1.3 },
      { term: 'telematics', weight: 1.6 },
      { term: 'adas', weight: 1.6 },
      { term: 'deductible', weight: 1.4 },
      { term: 'renewal', weight: 1.3 },
      { term: 'rate', weight: 1.2 },
    ],
  },
  {
    name: 'GDPR & Automated AI Decisioning',
    keywords: [
      { term: 'gdpr', weight: 1.9 },
      { term: 'art22', weight: 1.8 },
      { term: 'automated', weight: 1.6 },
      { term: 'decision', weight: 1.5 },
      { term: 'explainability', weight: 1.6 },
      { term: 'hitl', weight: 1.7 },
      { term: 'human', weight: 1.3 },
      { term: 'contest', weight: 1.3 },
      { term: 'annex', weight: 1.2 },
      { term: 'ai', weight: 1.3 },
      { term: 'denial', weight: 1.2 },
    ],
  },
  {
    name: 'PII Privacy & Field Redaction',
    keywords: [
      { term: 'pii', weight: 1.9 },
      { term: 'redact', weight: 1.8 },
      { term: 'iban', weight: 1.8 },
      { term: 'mask', weight: 1.6 },
      { term: 'privacy', weight: 1.5 },
      { term: 'dpo', weight: 1.6 },
      { term: 'identifier', weight: 1.4 },
      { term: 'policyholder', weight: 1.3 },
      { term: 'personal', weight: 1.3 },
      { term: 'plate', weight: 1.3 },
    ],
  },
  {
    name: 'Enterprise RAG & ACL Security',
    keywords: [
      { term: 'rag', weight: 1.9 },
      { term: 'acl', weight: 1.8 },
      { term: 'rbac', weight: 1.8 },
      { term: 'abac', weight: 1.8 },
      { term: 'pre-filter', weight: 1.8 },
      { term: 'retrieval', weight: 1.6 },
      { term: 'vector', weight: 1.5 },
      { term: 'citation', weight: 1.6 },
      { term: 'ground', weight: 1.5 },
      { term: 'leakage', weight: 1.6 },
      { term: 'hallucination', weight: 1.5 },
      { term: 'llm', weight: 1.5 },
      { term: 'hybrid', weight: 1.4 },
    ],
  },
  {
    name: 'M&A Valuation & Insider Wall',
    keywords: [
      { term: 'helios', weight: 2.0 },
      { term: 'mna', weight: 1.9 },
      { term: 'acquisition', weight: 1.9 },
      { term: 'valuation', weight: 1.7 },
      { term: 'synergy', weight: 1.7 },
      { term: 'bancassurance', weight: 1.8 },
      { term: 'offer', weight: 1.4 },
      { term: 'bond', weight: 1.4 },
      { term: 'tier2', weight: 1.5 },
      { term: 'financing', weight: 1.5 },
      { term: 'insider', weight: 1.6 },
      { term: 'mnpi', weight: 1.8 },
      { term: 'mar', weight: 1.6 },
      { term: 'board', weight: 1.3 },
    ],
  },
  {
    name: 'Regulatory Reporting & ACPR Audit',
    keywords: [
      { term: 'acpr', weight: 1.9 },
      { term: 'regulator', weight: 1.7 },
      { term: 'audit', weight: 1.6 },
      { term: 'report', weight: 1.4 },
      { term: 'statutory', weight: 1.5 },
      { term: 'compliance', weight: 1.3 },
      { term: 'notification', weight: 1.4 },
      { term: 'inspection', weight: 1.4 },
      { term: 'validation', weight: 1.3 },
      { term: 'timeline', weight: 1.3 },
    ],
  },
];

const HASH_DIM = 48;
const CONCEPT_DIM = CONCEPT_AXES.length;
const TOTAL_DIM = CONCEPT_DIM + HASH_DIM;

function fnv1aHash(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function embedText(text: string): Float32Array {
  const vec = new Float32Array(TOTAL_DIM);
  const normalized = normalizeText(text);
  const tokens = tokenize(text);

  // 1. Dense semantic concept projection (high signal weight)
  for (let axisIdx = 0; axisIdx < CONCEPT_AXES.length; axisIdx++) {
    const axis = CONCEPT_AXES[axisIdx];
    let axisScore = 0;
    for (const kw of axis.keywords) {
      let matches = 0;
      for (const tok of tokens) {
        if (tok === kw.term || tok.startsWith(kw.term)) {
          matches += 1;
        }
      }
      if (matches === 0 && normalized.includes(kw.term)) {
        matches = 0.6;
      }
      if (matches > 0) {
        // Sublinear saturation so repeated words don't dominate a single axis
        axisScore += kw.weight * (1 + Math.log1p(matches - 1) * 0.5);
      }
    }
    vec[axisIdx] = axisScore * 2.2;
  }

  // 2. Hashed subword trigram projection for lexical robustness on OOV queries
  const trigrams = extractCharTrigrams(text);
  const trigramWeight = 0.28 / Math.sqrt(Math.max(trigrams.length, 1));
  for (const tg of trigrams) {
    const h = fnv1aHash(tg);
    const bucket = CONCEPT_DIM + (h % HASH_DIM);
    const sign = (h & 1) === 0 ? 1 : -1;
    vec[bucket] += sign * trigramWeight;
  }

  // 3. L2 normalization
  let normSq = 0;
  for (let i = 0; i < TOTAL_DIM; i++) {
    normSq += vec[i] * vec[i];
  }
  const norm = Math.sqrt(normSq);
  if (norm > 0) {
    for (let i = 0; i < TOTAL_DIM; i++) {
      vec[i] /= norm;
    }
  }

  return vec;
}

export function cosineSimilarity(a: Float32Array, b: Float32Array): number {
  let dot = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
  }
  return Math.max(0, Math.min(1, dot));
}

export interface SemanticIndex {
  vectors: Map<string, Float32Array>;
}

export function buildSemanticIndex(corpus: CorpusChunk[]): SemanticIndex {
  const vectors = new Map<string, Float32Array>();
  for (const chunk of corpus) {
    const composite = `${chunk.docTitle}. ${chunk.section}. ${chunk.domainTags.join(' ')}. ${chunk.content}`;
    vectors.set(chunk.id, embedText(composite));
  }
  return { vectors };
}

export interface SemanticScoreResult {
  chunkId: string;
  cosine: number;
  activatedConcepts: ConceptActivation[];
}

export function scoreSemantic(
  query: string,
  index: SemanticIndex
): Map<string, SemanticScoreResult> {
  const queryVec = embedText(query);
  const results = new Map<string, SemanticScoreResult>();

  for (const [chunkId, chunkVec] of index.vectors.entries()) {
    const cosine = cosineSimilarity(queryVec, chunkVec);

    const activatedConcepts: ConceptActivation[] = [];
    for (let i = 0; i < CONCEPT_DIM; i++) {
      const joint = queryVec[i] * chunkVec[i];
      if (joint > 0.015) {
        activatedConcepts.push({
          axis: CONCEPT_AXES[i].name,
          weight: Number(joint.toFixed(3)),
        });
      }
    }
    activatedConcepts.sort((a, b) => b.weight - a.weight);

    results.set(chunkId, {
      chunkId,
      cosine: Number(cosine.toFixed(4)),
      activatedConcepts: activatedConcepts.slice(0, 3),
    });
  }

  return results;
}
