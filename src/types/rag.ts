export type ClearanceLevel = 1 | 2 | 3 | 4;

export type ClassificationLabel =
  | 'L1 PUBLIC'
  | 'L2 INTERNAL'
  | 'L3 CONFIDENTIAL'
  | 'L4 RESTRICTED';

export type Department =
  | 'Claims'
  | 'Underwriting'
  | 'Actuarial'
  | 'Legal & Compliance'
  | 'External Audit'
  | 'Executive & M&A';

export type RegionScope = 'EU-FR' | 'EU-GROUP' | 'GLOBAL';

export interface PrincipalAttributes {
  piiMasked: boolean;
  mnaCleared: boolean;
  auditOverride: boolean;
  solvencyCommittee: boolean;
  external: boolean;
}

export interface Principal {
  id: string;
  name: string;
  roleTitle: string;
  shortLabel: string;
  department: Department;
  clearanceLevel: ClearanceLevel;
  region: RegionScope;
  scopedDossiers: string[];
  attributes: PrincipalAttributes;
  description: string;
  shortcutKey: string;
}

export type PiiCategory =
  | 'PII_NAME'
  | 'PII_IBAN'
  | 'PII_POLICY_ID'
  | 'PII_PHONE'
  | 'PII_VEHICLE';

export interface PiiSpan {
  text: string;
  category: PiiCategory;
  replacement: string;
}

export interface ChunkAclPolicy {
  minClearance: ClearanceLevel;
  allowedDepartments: Department[];
  allowedRegions: RegionScope[];
  requireAttributes?: Array<keyof PrincipalAttributes>;
  allowAuditOverride?: boolean;
  externalDossierTag?: string;
  containsPii: boolean;
  piiSpans?: PiiSpan[];
}

export interface CorpusChunk {
  id: string;
  docId: string;
  docTitle: string;
  section: string;
  effectiveDate: string;
  ownerDept: Department;
  classification: ClassificationLabel;
  domainTags: string[];
  content: string;
  acl: ChunkAclPolicy;
}

export type AclVerdict = 'ALLOW' | 'REDACT' | 'DENY';

export interface RuleCheck {
  ruleId: string;
  label: string;
  outcome: 'PASS' | 'FAIL' | 'MASK' | 'OVERRIDE';
  detail: string;
}

export interface RedactionRecord {
  category: PiiCategory;
  original: string;
  replacement: string;
}

export interface AclDecision {
  verdict: AclVerdict;
  policyId: string;
  summary: string;
  ruleTrace: RuleCheck[];
  redactionsApplied: RedactionRecord[];
  effectiveContent: string;
}

export interface TermMatch {
  term: string;
  tf: number;
  idf: number;
  contribution: number;
}

export interface ConceptActivation {
  axis: string;
  weight: number;
}

export interface ScoreBreakdown {
  bm25Raw: number;
  bm25Norm: number;
  bm25Rank: number;
  semanticCosine: number;
  semanticNorm: number;
  semanticRank: number;
  hybridScore: number;
  hybridRank: number;
  matchedTerms: TermMatch[];
  activatedConcepts: ConceptActivation[];
}

export interface EvaluatedChunk {
  chunk: CorpusChunk;
  scores: ScoreBreakdown;
  acl: AclDecision;
  inContext: boolean;
  postFilterDropped: boolean;
}

export interface InlineCitation {
  index: number;
  chunkId: string;
  docId: string;
  section: string;
  quote: string;
  aclVerdict: 'ALLOW' | 'REDACT';
  score: number;
}

export interface SynthesisSegment {
  text: string;
  citationIndices: number[];
}

export interface GroundingVerification {
  zeroLeakageVerified: boolean;
  deniedChunksInContext: number;
  totalAuthorizedChunks: number;
  redactionsInContext: number;
  citationCoveragePct: number;
}

export interface SynthesizedAnswer {
  status: 'GROUNDED' | 'PARTIAL_REDACTED' | 'REFUSED_ACL' | 'NO_MATCH';
  headline: string;
  segments: SynthesisSegment[];
  citations: InlineCitation[];
  verification: GroundingVerification;
}

export type RetrievalStrategy = 'pre-filter' | 'post-filter';
export type FusionMethod = 'weighted' | 'rrf';

export interface RetrievalConfig {
  alpha: number;
  topK: number;
  fusionMethod: FusionMethod;
  strategy: RetrievalStrategy;
  minScoreThreshold: number;
}

export interface PipelineTelemetry {
  tokenizeMs: number;
  bm25Ms: number;
  semanticMs: number;
  aclEvalMs: number;
  synthesisMs: number;
  totalMs: number;
  corpusSize: number;
  candidateCount: number;
  allowedCount: number;
  redactedCount: number;
  deniedCount: number;
  preFilterContextCount: number;
  postFilterContextCount: number;
  recallDropPct: number;
}

export interface RetrievalRunResult {
  query: string;
  queryTokens: string[];
  principal: Principal;
  config: RetrievalConfig;
  evaluatedChunks: EvaluatedChunk[];
  contextChunks: EvaluatedChunk[];
  answer: SynthesizedAnswer;
  telemetry: PipelineTelemetry;
}

export interface QueryPreset {
  id: string;
  label: string;
  tag: string;
  query: string;
  recommendedRoleId?: string;
  description: string;
}
