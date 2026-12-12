import type {
  EvaluatedChunk,
  InlineCitation,
  Principal,
  SynthesizedAnswer,
  SynthesisSegment,
} from '@/types/rag';
import { tokenize } from './tokenizer';

function splitSentences(text: string): string[] {
  const raw = text
    .split(/(?<=[.!?])\s+(?=[A-Z\[])/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  return raw.length > 0 ? raw : [text.trim()];
}

function selectBestSentence(content: string, queryTokens: Set<string>): string {
  const sentences = splitSentences(content);
  if (sentences.length === 1) return sentences[0];

  let bestSentence = sentences[0];
  let bestScore = -1;

  for (let i = 0; i < sentences.length; i++) {
    const s = sentences[i];
    const tokens = tokenize(s);
    let overlap = 0;
    for (const t of tokens) {
      if (queryTokens.has(t)) overlap += 1;
    }
    // Mild positional prior toward lead sentence when tie-breaking
    const score = overlap / Math.sqrt(Math.max(tokens.length, 1)) + (i === 0 ? 0.08 : 0);
    if (score > bestScore) {
      bestScore = score;
      bestSentence = s;
    }
  }

  return bestSentence;
}

export function synthesizeGroundedAnswer(
  query: string,
  principal: Principal,
  evaluatedChunks: EvaluatedChunk[],
  contextChunks: EvaluatedChunk[]
): { answer: SynthesizedAnswer; synthesisMs: number } {
  const t0 = performance.now();

  // Defense-in-depth invariant: strictly enforce zero DENY chunks enter synthesis
  const deniedInContext = contextChunks.filter((c) => c.acl.verdict === 'DENY');
  const authorizedContext = contextChunks.filter((c) => c.acl.verdict !== 'DENY');
  const totalDeniedCandidates = evaluatedChunks.filter(
    (c) => c.acl.verdict === 'DENY'
  ).length;

  if (evaluatedChunks.length === 0) {
    const t1 = performance.now();
    return {
      answer: {
        status: 'NO_MATCH',
        headline: 'No relevant governance chunks matched the query threshold.',
        segments: [
          {
            text: 'No indexed policy or regulatory clauses exceeded the minimum hybrid relevance score. Broaden the query terms or adjust the BM25/Semantic balance.',
            citationIndices: [],
          },
        ],
        citations: [],
        verification: {
          zeroLeakageVerified: true,
          deniedChunksInContext: 0,
          totalAuthorizedChunks: 0,
          redactionsInContext: 0,
          citationCoveragePct: 100,
        },
      },
      synthesisMs: Number((t1 - t0).toFixed(2)),
    };
  }

  if (authorizedContext.length === 0) {
    const topDenied = evaluatedChunks.find((c) => c.acl.verdict === 'DENY');
    const policyRef = topDenied?.acl.policyId ?? 'POL-DENY-DEFAULT';
    const t1 = performance.now();
    return {
      answer: {
        status: 'REFUSED_ACL',
        headline: `Access Denied — Fail-Closed Zero-Leakage Refusal (${policyRef})`,
        segments: [
          {
            text: `Synthesis aborted for ${principal.name} (${principal.roleTitle}, L${principal.clearanceLevel}). ${totalDeniedCandidates} relevant governance chunk(s) matched the query, but 0 were authorized under active RBAC/ABAC policy. Per SEC-AI-003 §4.2, the pipeline failed closed without falling back to parametric memory.`,
            citationIndices: [],
          },
        ],
        citations: [],
        verification: {
          zeroLeakageVerified: deniedInContext.length === 0,
          deniedChunksInContext: deniedInContext.length,
          totalAuthorizedChunks: 0,
          redactionsInContext: 0,
          citationCoveragePct: 100,
        },
      },
      synthesisMs: Number((t1 - t0).toFixed(2)),
    };
  }

  const queryTokenSet = new Set(tokenize(query));
  const citations: InlineCitation[] = [];
  const segments: SynthesisSegment[] = [];

  let totalRedactions = 0;

  authorizedContext.forEach((item, idx) => {
    const citationIndex = idx + 1;
    const effectiveText = item.acl.effectiveContent;
    const supportingSentence = selectBestSentence(effectiveText, queryTokenSet);

    if (item.acl.verdict === 'REDACT') {
      totalRedactions += item.acl.redactionsApplied.length;
    }

    citations.push({
      index: citationIndex,
      chunkId: item.chunk.id,
      docId: item.chunk.docId,
      section: item.chunk.section,
      quote: supportingSentence,
      aclVerdict: item.acl.verdict === 'REDACT' ? 'REDACT' : 'ALLOW',
      score: item.scores.hybridScore,
    });

    segments.push({
      text: `${item.chunk.docId} (${item.chunk.section}): ${supportingSentence}`,
      citationIndices: [citationIndex],
    });
  });

  // Verify zero unredacted PII leaked if principal.attributes.piiMasked is true
  let piiLeakDetected = false;
  if (principal.attributes.piiMasked) {
    const combinedOutput = segments.map((s) => s.text).join(' ');
    for (const item of authorizedContext) {
      for (const span of item.chunk.acl.piiSpans ?? []) {
        if (combinedOutput.includes(span.text)) {
          piiLeakDetected = true;
        }
      }
    }
  }

  const citedSegments = segments.filter((s) => s.citationIndices.length > 0).length;
  const citationCoveragePct =
    segments.length > 0 ? Math.round((citedSegments / segments.length) * 100) : 0;

  const hasRedactions = totalRedactions > 0;
  const blockedNote =
    totalDeniedCandidates > 0
      ? ` · ${totalDeniedCandidates} restricted chunk${totalDeniedCandidates > 1 ? 's' : ''} withheld`
      : '';

  const headline = hasRedactions
    ? `Grounded Answer (${authorizedContext.length} sources · ${totalRedactions} PII field${totalRedactions > 1 ? 's' : ''} masked${blockedNote})`
    : `Grounded Answer (${authorizedContext.length} authorized source${authorizedContext.length > 1 ? 's' : ''}${blockedNote})`;

  const t1 = performance.now();

  return {
    answer: {
      status: hasRedactions ? 'PARTIAL_REDACTED' : 'GROUNDED',
      headline,
      segments,
      citations,
      verification: {
        zeroLeakageVerified: deniedInContext.length === 0 && !piiLeakDetected,
        deniedChunksInContext: deniedInContext.length,
        totalAuthorizedChunks: authorizedContext.length,
        redactionsInContext: totalRedactions,
        citationCoveragePct,
      },
    },
    synthesisMs: Number((t1 - t0).toFixed(2)),
  };
}
