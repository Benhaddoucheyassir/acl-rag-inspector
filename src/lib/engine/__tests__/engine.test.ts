import { describe, expect, it } from 'vitest';
import { GOVERNANCE_CORPUS } from '@/data/corpus';
import { ENTERPRISE_PRINCIPALS, getPrincipalById } from '@/data/principals';
import { QUERY_PRESETS } from '@/data/presets';
import { buildBm25Index, scoreBm25 } from '../bm25';
import { createHybridIndex, runHybridScoring } from '../hybrid';
import {
  DEFAULT_RETRIEVAL_CONFIG,
  runAclRetrievalPipeline,
} from '../pipeline';
import { computeRoleAccessMatrix, evaluateChunkAcl } from '../policy';
import { buildSemanticIndex, scoreSemantic } from '../semantic';
import { tokenize } from '../tokenizer';

describe('Tokenizer & Domain Normalization', () => {
  it('normalizes insurance & regulatory compounds and removes stopwords', () => {
    const tokens = tokenize(
      'What is the Solvency II Excess-of-Loss M&A policy under Art. 22?'
    );
    expect(tokens).toContain('solvency-ii');
    expect(tokens).toContain('xol');
    expect(tokens).toContain('mna');
    expect(tokens).toContain('art22');
    expect(tokens).not.toContain('what');
    expect(tokens).not.toContain('the');
  });
});

describe('Hybrid Retrieval Engine (BM25 + Dense Semantic + RRF)', () => {
  const bm25Index = buildBm25Index(GOVERNANCE_CORPUS);
  const semanticIndex = buildSemanticIndex(GOVERNANCE_CORPUS);
  const hybridIndex = createHybridIndex(GOVERNANCE_CORPUS);

  it('ranks exact lexical acronym queries accurately via Okapi BM25', () => {
    const scores = scoreBm25('DORA RTO RPO failover ACPR', bm25Index);
    const doraC1 = scores.get('DORA-014-C1');
    const heliosC1 = scores.get('MNA-07-C1');
    expect(doraC1).toBeDefined();
    expect(heliosC1).toBeDefined();
    expect(doraC1!.rawScore).toBeGreaterThan(heliosC1!.rawScore);
    expect(doraC1!.matchedTerms.map((t) => t.term)).toContain('dora');
    expect(doraC1!.matchedTerms.map((t) => t.term)).toContain('rto');
  });

  it('retrieves conceptually matching chunks via dense semantic similarity with low lexical overlap', () => {
    const scores = scoreSemantic(
      'regulatory capital cushion under windstorm stress',
      semanticIndex
    );
    const solvencyStress = scores.get('ACT-RES-C2');
    const fleetPricing = scores.get('UW-09-C2');
    expect(solvencyStress!.cosine).toBeGreaterThan(0.5);
    expect(solvencyStress!.cosine).toBeGreaterThan(fleetPricing!.cosine);
    expect(solvencyStress!.activatedConcepts.length).toBeGreaterThan(0);
  });

  it('supports weighted linear fusion across alpha extremes and RRF fusion', () => {
    const query = 'catastrophe claims thresholds IBNR buffer';
    const pureBm25 = runHybridScoring(query, hybridIndex, 0, 'weighted');
    const pureSemantic = runHybridScoring(query, hybridIndex, 1, 'weighted');
    const rrf = runHybridScoring(query, hybridIndex, 0.55, 'rrf');

    expect(pureBm25.ranked[0].scores.hybridScore).toBeCloseTo(
      pureBm25.ranked[0].scores.bm25Norm,
      3
    );
    expect(pureSemantic.ranked[0].scores.hybridScore).toBeCloseTo(
      pureSemantic.ranked[0].scores.semanticNorm,
      3
    );
    expect(rrf.ranked[0].scores.hybridScore).toBeGreaterThan(0);
    expect(rrf.ranked[0].scores.hybridRank).toBe(1);
  });
});

describe('RBAC & ABAC Policy Decision Point (PDP)', () => {
  const claimsAdjuster = getPrincipalById('claims-adjuster');
  const riskActuary = getPrincipalById('risk-actuary');
  const complianceOfficer = getPrincipalById('compliance-officer');
  const externalAuditor = getPrincipalById('external-auditor');

  const getChunk = (id: string) =>
    GOVERNANCE_CORPUS.find((c) => c.id === id)!;

  it('enforces clearance hierarchy (L2 Claims blocked from L3 Actuarial IBNR)', () => {
    const decision = evaluateChunkAcl(getChunk('ACT-RES-C1'), claimsAdjuster);
    expect(decision.verdict).toBe('DENY');
    expect(decision.policyId).toBe('POL-RBAC-CLEARANCE');
    expect(decision.effectiveContent).toBe('');
  });

  it('applies dynamic field-level PII redaction for masked principals', () => {
    const decision = evaluateChunkAcl(getChunk('CLM-402-C2'), claimsAdjuster);
    expect(decision.verdict).toBe('REDACT');
    expect(decision.policyId).toBe('POL-PII-FIELD-MASK');
    expect(decision.redactionsApplied.length).toBe(3);
    expect(decision.effectiveContent).not.toContain('Henri Lemaire');
    expect(decision.effectiveContent).not.toContain(
      'FR7630006000011234567890189'
    );
    expect(decision.effectiveContent).toContain('[REDACTED:PII_NAME]');
    expect(decision.effectiveContent).toContain('[REDACTED:IBAN]');
  });

  it('grants unmasked L4 SIU dossier access to Chief Compliance Officer', () => {
    const decision = evaluateChunkAcl(getChunk('SIU-881-C1'), complianceOfficer);
    expect(decision.verdict).toBe('ALLOW');
    expect(decision.effectiveContent).toContain('Karim Benjelloun');
  });

  it('enforces non-overridable MAR Insider Wall (mnaCleared) even against Compliance auditOverride', () => {
    const blocked = evaluateChunkAcl(getChunk('MNA-07-C1'), complianceOfficer);
    expect(blocked.verdict).toBe('DENY');
    expect(blocked.policyId).toBe('POL-ABAC-MNPI-WALL');

    // What-if simulation: granting mnaCleared + Executive & M&A unlocks it
    const mnaExecutive = {
      ...complianceOfficer,
      department: 'Executive & M&A' as const,
      attributes: { ...complianceOfficer.attributes, mnaCleared: true },
    };
    const allowed = evaluateChunkAcl(getChunk('MNA-07-C1'), mnaExecutive);
    expect(allowed.verdict).toBe('ALLOW');
  });

  it('isolates External Auditor to L1 statutory docs and explicitly granted dossiers', () => {
    const doraGranted = evaluateChunkAcl(
      getChunk('DORA-014-C1'),
      externalAuditor
    );
    expect(doraGranted.verdict).toBe('ALLOW');
    expect(doraGranted.policyId).toBe('POL-ALLOW-SCOPED-AUDIT');

    const claimsDenied = evaluateChunkAcl(
      getChunk('CLM-402-C1'),
      externalAuditor
    );
    expect(claimsDenied.verdict).toBe('DENY');
    expect(claimsDenied.policyId).toBe('POL-EXT-SCOPE');
  });

  it('enforces committee ABAC claim (solvencyCommittee) on EIOPA stress test', () => {
    const actuaryDecision = evaluateChunkAcl(
      getChunk('ACT-RES-C2'),
      riskActuary
    );
    expect(actuaryDecision.verdict).toBe('ALLOW');

    const underwriter = getPrincipalById('underwriting-lead');
    const uwDecision = evaluateChunkAcl(getChunk('ACT-RES-C2'), underwriter);
    expect(uwDecision.verdict).toBe('DENY');
  });
});

describe('End-to-End Zero-Leakage & Pre-Filter vs Post-Filter Guarantees', () => {
  it('demonstrates recall preservation in pre-filter vs recall drop in post-filter', () => {
    const claimsAdjuster = getPrincipalById('claims-adjuster');
    const query =
      'catastrophe claims thresholds IBNR reserve buffers SIU collision ring fraud';

    const preResult = runAclRetrievalPipeline(query, claimsAdjuster, {
      ...DEFAULT_RETRIEVAL_CONFIG,
      topK: 4,
      strategy: 'pre-filter',
    });
    const postResult = runAclRetrievalPipeline(query, claimsAdjuster, {
      ...DEFAULT_RETRIEVAL_CONFIG,
      topK: 4,
      strategy: 'post-filter',
    });

    expect(preResult.contextChunks.length).toBeGreaterThanOrEqual(
      postResult.contextChunks.length
    );
    expect(preResult.telemetry.recallDropPct).toBeGreaterThan(0);
  });

  it('fails closed with REFUSED_ACL when all matching chunks are denied', () => {
    const complianceOfficer = getPrincipalById('compliance-officer');
    const result = runAclRetrievalPipeline(
      'Project Helios non-binding acquisition valuation Tier-2 bond financing',
      complianceOfficer,
      DEFAULT_RETRIEVAL_CONFIG
    );

    // Ensure MNA chunks are strictly denied
    const mnaChunks = result.evaluatedChunks.filter(
      (c) => c.chunk.docId === 'BRD-MNA-07'
    );
    expect(mnaChunks.length).toBeGreaterThan(0);
    for (const c of mnaChunks) {
      expect(c.acl.verdict).toBe('DENY');
      expect(c.inContext).toBe(false);
    }

    // External auditor gets pure REFUSED_ACL on Project Helios
    const externalAuditor = getPrincipalById('external-auditor');
    const extResult = runAclRetrievalPipeline(
      'Project Helios bancassurance acquisition valuation synergies',
      externalAuditor,
      DEFAULT_RETRIEVAL_CONFIG
    );
    expect(extResult.answer.status).toBe('REFUSED_ACL');
    expect(extResult.answer.verification.zeroLeakageVerified).toBe(true);
    expect(extResult.contextChunks.length).toBe(0);
  });

  it('maintains 100% zero-leakage and valid citations across every principal and preset query', () => {
    for (const principal of ENTERPRISE_PRINCIPALS) {
      for (const preset of QUERY_PRESETS) {
        const result = runAclRetrievalPipeline(
          preset.query,
          principal,
          DEFAULT_RETRIEVAL_CONFIG
        );

        expect(result.answer.verification.zeroLeakageVerified).toBe(true);
        expect(result.answer.verification.deniedChunksInContext).toBe(0);

        // No denied chunk may ever appear in context or citations
        const deniedIds = new Set(
          result.evaluatedChunks
            .filter((c) => c.acl.verdict === 'DENY')
            .map((c) => c.chunk.id)
        );
        for (const ctx of result.contextChunks) {
          expect(deniedIds.has(ctx.chunk.id)).toBe(false);
        }
        for (const cit of result.answer.citations) {
          expect(deniedIds.has(cit.chunkId)).toBe(false);
        }

        // Masked principals must never receive raw PII in synthesized text
        if (principal.attributes.piiMasked) {
          const rendered = result.answer.segments.map((s) => s.text).join(' ');
          for (const ctx of result.contextChunks) {
            for (const span of ctx.chunk.acl.piiSpans ?? []) {
              expect(rendered).not.toContain(span.text);
            }
          }
        }
      }
    }
  });

  it('computes accurate cross-role access matrix rows', () => {
    const matrix = computeRoleAccessMatrix(
      GOVERNANCE_CORPUS.slice(0, 5),
      ENTERPRISE_PRINCIPALS
    );
    expect(matrix).toHaveLength(5);
    for (const row of matrix) {
      expect(Object.keys(row.verdicts)).toHaveLength(
        ENTERPRISE_PRINCIPALS.length
      );
    }
  });
});
