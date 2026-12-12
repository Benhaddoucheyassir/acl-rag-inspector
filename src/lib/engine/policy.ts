import type {
  AclDecision,
  AclVerdict,
  CorpusChunk,
  EvaluatedChunk,
  Principal,
  RedactionRecord,
  RetrievalStrategy,
  RuleCheck,
} from '@/types/rag';
import type { RankedHybridChunk } from './hybrid';

const CLEARANCE_LABELS: Record<number, string> = {
  1: 'L1 Public',
  2: 'L2 Internal',
  3: 'L3 Confidential',
  4: 'L4 Restricted',
};

function regionAllowed(principal: Principal, chunk: CorpusChunk): boolean {
  const allowed = chunk.acl.allowedRegions;
  if (allowed.includes('GLOBAL')) return true;
  if (principal.region === 'GLOBAL') return true;
  if (allowed.includes(principal.region)) return true;
  if (principal.region === 'EU-GROUP' && allowed.includes('EU-FR')) return true;
  return false;
}

export function evaluateChunkAcl(
  chunk: CorpusChunk,
  principal: Principal
): AclDecision {
  const ruleTrace: RuleCheck[] = [];
  let firstFailure: { policyId: string; summary: string } | null = null;
  let grantedByExternalScope = false;

  const recordFail = (
    ruleId: string,
    label: string,
    detail: string,
    policyId: string,
    summary: string
  ) => {
    ruleTrace.push({ ruleId, label, outcome: 'FAIL', detail });
    if (!firstFailure) {
      firstFailure = { policyId, summary };
    }
  };

  // 1. External principal strict isolation gate
  if (principal.attributes.external) {
    const hasScopedDossier =
      Boolean(chunk.acl.externalDossierTag) &&
      principal.scopedDossiers.includes(chunk.acl.externalDossierTag as string);
    const isPublicExternal =
      chunk.acl.minClearance === 1 &&
      chunk.acl.allowedDepartments.includes('External Audit');

    if (hasScopedDossier) {
      grantedByExternalScope = true;
      ruleTrace.push({
        ruleId: 'EXT-SCOPE',
        label: 'External Dossier Grant',
        outcome: 'OVERRIDE',
        detail: `Scoped regulator grant [${chunk.acl.externalDossierTag}] permits statutory read`,
      });
    } else if (isPublicExternal) {
      ruleTrace.push({
        ruleId: 'EXT-SCOPE',
        label: 'Public Statutory Access',
        outcome: 'PASS',
        detail: 'L1 Public document explicitly open to External Audit',
      });
    } else {
      const requiredGrant = chunk.acl.externalDossierTag
        ? `dossier grant [${chunk.acl.externalDossierTag}]`
        : 'internal employment boundary';
      recordFail(
        'EXT-SCOPE',
        'External Isolation Gate',
        `External principal denied: requires ${requiredGrant}`,
        'POL-EXT-SCOPE',
        `External principal blocked — lacks ${requiredGrant} for ${chunk.docId}`
      );
    }
  }

  // 2. Mandatory ABAC attribute constraints (evaluated before RBAC overrides for non-overridable walls)
  const requiredAttrs = chunk.acl.requireAttributes ?? [];
  for (const attr of requiredAttrs) {
    const hasAttr = principal.attributes[attr];
    if (hasAttr) {
      ruleTrace.push({
        ruleId: `ABAC-${attr.toUpperCase()}`,
        label: `ABAC Claim: ${attr}`,
        outcome: 'PASS',
        detail: `Principal holds verified claim ${attr}=true`,
      });
    } else if (attr === 'mnaCleared') {
      recordFail(
        'ABAC-MNPI-WALL',
        'MAR Insider Wall (mnaCleared)',
        'Material Non-Public Information (MNPI) wall: cannot be bypassed by Compliance auditOverride',
        'POL-ABAC-MNPI-WALL',
        'Blocked by MAR Insider Wall — principal lacks mnaCleared ABAC claim (non-overridable)'
      );
    } else if (
      chunk.acl.allowAuditOverride &&
      principal.attributes.auditOverride
    ) {
      ruleTrace.push({
        ruleId: `ABAC-${attr.toUpperCase()}`,
        label: `ABAC Claim: ${attr}`,
        outcome: 'OVERRIDE',
        detail: `Compliance auditOverride satisfies missing [${attr}] attribute`,
      });
    } else {
      recordFail(
        `ABAC-${attr.toUpperCase()}`,
        `ABAC Claim: ${attr}`,
        `Principal lacks required attribute ${attr}=true`,
        'POL-ABAC-ATTR',
        `Missing required ABAC claim [${attr}] for ${chunk.docId}`
      );
    }
  }

  // 3. Clearance tier check (internal principals or non-scoped external checks)
  if (!grantedByExternalScope) {
    if (principal.clearanceLevel >= chunk.acl.minClearance) {
      ruleTrace.push({
        ruleId: 'RBAC-CLEARANCE',
        label: 'Clearance Hierarchy',
        outcome: 'PASS',
        detail: `${CLEARANCE_LABELS[principal.clearanceLevel]} >= required ${CLEARANCE_LABELS[chunk.acl.minClearance]}`,
      });
    } else {
      recordFail(
        'RBAC-CLEARANCE',
        'Clearance Hierarchy',
        `${CLEARANCE_LABELS[principal.clearanceLevel]} < required ${CLEARANCE_LABELS[chunk.acl.minClearance]} (${chunk.classification})`,
        'POL-RBAC-CLEARANCE',
        `Insufficient clearance: ${CLEARANCE_LABELS[principal.clearanceLevel]} < required ${CLEARANCE_LABELS[chunk.acl.minClearance]}`
      );
    }
  }

  // 4. Department boundary check
  if (!principal.attributes.external) {
    const deptAllowed =
      chunk.acl.allowedDepartments.length === 0 ||
      chunk.acl.allowedDepartments.includes(principal.department);

    if (deptAllowed) {
      ruleTrace.push({
        ruleId: 'RBAC-DEPT',
        label: 'Department Scope',
        outcome: 'PASS',
        detail: `Department [${principal.department}] authorized for ${chunk.ownerDept} corpus`,
      });
    } else if (
      chunk.acl.allowAuditOverride &&
      principal.attributes.auditOverride
    ) {
      ruleTrace.push({
        ruleId: 'RBAC-DEPT',
        label: 'Department Scope',
        outcome: 'OVERRIDE',
        detail: `Compliance auditOverride bypasses [${chunk.acl.allowedDepartments.join(', ')}] restriction`,
      });
    } else {
      recordFail(
        'RBAC-DEPT',
        'Department Scope',
        `Department [${principal.department}] outside allowed [${chunk.acl.allowedDepartments.join(', ')}]`,
        'POL-RBAC-DEPT',
        `Department boundary violation: [${principal.department}] not in [${chunk.acl.allowedDepartments.join(', ')}]`
      );
    }
  }

  // 5. Regional sovereignty check
  if (regionAllowed(principal, chunk)) {
    ruleTrace.push({
      ruleId: 'ABAC-REGION',
      label: 'Regional Residency',
      outcome: 'PASS',
      detail: `Region [${principal.region}] permitted within [${chunk.acl.allowedRegions.join(', ')}]`,
    });
  } else {
    recordFail(
      'ABAC-REGION',
      'Regional Residency',
      `Region [${principal.region}] excluded from [${chunk.acl.allowedRegions.join(', ')}]`,
      'POL-ABAC-REGION',
      `Regional boundary blocked: principal [${principal.region}] outside [${chunk.acl.allowedRegions.join(', ')}]`
    );
  }

  // Fail-closed deny decision
  if (firstFailure) {
    const failure = firstFailure as { policyId: string; summary: string };
    return {
      verdict: 'DENY',
      policyId: failure.policyId,
      summary: failure.summary,
      ruleTrace,
      redactionsApplied: [],
      effectiveContent: '',
    };
  }

  // 6. Field-level dynamic PII masking gate
  if (chunk.acl.containsPii && chunk.acl.piiSpans && chunk.acl.piiSpans.length > 0) {
    if (principal.attributes.piiMasked) {
      let maskedContent = chunk.content;
      const redactionsApplied: RedactionRecord[] = [];

      for (const span of chunk.acl.piiSpans) {
        if (maskedContent.includes(span.text)) {
          maskedContent = maskedContent.split(span.text).join(span.replacement);
          redactionsApplied.push({
            category: span.category,
            original: span.text,
            replacement: span.replacement,
          });
        }
      }

      if (redactionsApplied.length > 0) {
        ruleTrace.push({
          ruleId: 'PII-FIELD-MASK',
          label: 'GDPR PII Minimization',
          outcome: 'MASK',
          detail: `Masked ${redactionsApplied.length} sensitive span(s): ${redactionsApplied
            .map((r) => r.category)
            .join(', ')}`,
        });

        return {
          verdict: 'REDACT',
          policyId: 'POL-PII-FIELD-MASK',
          summary: `Authorized with ${redactionsApplied.length} PII field(s) dynamically redacted`,
          ruleTrace,
          redactionsApplied,
          effectiveContent: maskedContent,
        };
      }
    } else {
      ruleTrace.push({
        ruleId: 'PII-FIELD-MASK',
        label: 'GDPR PII Minimization',
        outcome: 'PASS',
        detail: 'Principal holds unmasked PII clearance (piiMasked=false); access audit-logged',
      });
    }
  }

  return {
    verdict: 'ALLOW',
    policyId: grantedByExternalScope
      ? 'POL-ALLOW-SCOPED-AUDIT'
      : chunk.acl.containsPii
        ? 'POL-ALLOW-UNMASKED-AUDIT'
        : 'POL-ALLOW-RBAC',
    summary: grantedByExternalScope
      ? `Authorized via scoped regulator grant [${chunk.acl.externalDossierTag}]`
      : `Authorized (${CLEARANCE_LABELS[principal.clearanceLevel]} · ${principal.department})`,
    ruleTrace,
    redactionsApplied: [],
    effectiveContent: chunk.content,
  };
}

export function applyRetrievalStrategy(
  ranked: RankedHybridChunk[],
  principal: Principal,
  topK: number,
  strategy: RetrievalStrategy,
  minScoreThreshold: number
): {
  evaluatedChunks: EvaluatedChunk[];
  contextChunks: EvaluatedChunk[];
  preFilterContextCount: number;
  postFilterContextCount: number;
  aclEvalMs: number;
} {
  const t0 = performance.now();

  const relevantRanked = ranked.filter(
    (item) => item.scores.hybridScore >= minScoreThreshold
  );

  // Evaluate ACL on all relevant candidates for full inspector audit visibility
  const evaluatedAll = relevantRanked.map((item) => ({
    chunk: item.chunk,
    scores: item.scores,
    acl: evaluateChunkAcl(item.chunk, principal),
  }));

  // Compute both pre-filter and post-filter context sets so UI can quantify recall drop live
  const preFilterIds = new Set<string>();
  for (const item of evaluatedAll) {
    if (item.acl.verdict !== 'DENY' && preFilterIds.size < topK) {
      preFilterIds.add(item.chunk.id);
    }
  }

  const globalTopK = evaluatedAll.slice(0, topK);
  const postFilterIds = new Set<string>();
  const postFilterDroppedIds = new Set<string>();
  for (const item of globalTopK) {
    if (item.acl.verdict !== 'DENY') {
      postFilterIds.add(item.chunk.id);
    } else {
      postFilterDroppedIds.add(item.chunk.id);
    }
  }

  const activeIds = strategy === 'pre-filter' ? preFilterIds : postFilterIds;

  const evaluatedChunks: EvaluatedChunk[] = evaluatedAll.map((item) => ({
    ...item,
    inContext: activeIds.has(item.chunk.id),
    postFilterDropped: postFilterDroppedIds.has(item.chunk.id),
  }));

  const contextChunks = evaluatedChunks.filter((c) => c.inContext);
  const t1 = performance.now();

  return {
    evaluatedChunks,
    contextChunks,
    preFilterContextCount: preFilterIds.size,
    postFilterContextCount: postFilterIds.size,
    aclEvalMs: Number((t1 - t0).toFixed(2)),
  };
}

export interface RoleMatrixRow {
  chunkId: string;
  docId: string;
  classification: CorpusChunk['classification'];
  verdicts: Record<string, { verdict: AclVerdict; policyId: string; summary: string }>;
}

export function computeRoleAccessMatrix(
  chunks: CorpusChunk[],
  principals: Principal[]
): RoleMatrixRow[] {
  return chunks.map((chunk) => {
    const verdicts: RoleMatrixRow['verdicts'] = {};
    for (const principal of principals) {
      const decision = evaluateChunkAcl(chunk, principal);
      verdicts[principal.id] = {
        verdict: decision.verdict,
        policyId: decision.policyId,
        summary: decision.summary,
      };
    }
    return {
      chunkId: chunk.id,
      docId: chunk.docId,
      classification: chunk.classification,
      verdicts,
    };
  });
}
