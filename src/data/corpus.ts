import type { CorpusChunk } from '@/types/rag';

export const GOVERNANCE_CORPUS: CorpusChunk[] = [
  // 1. POL-CLM-402 — Claims Handling & Catastrophe Playbook (L2)
  {
    id: 'CLM-402-C1',
    docId: 'POL-CLM-402',
    docTitle: 'Motor & Catastrophe Claims Handling Playbook',
    section: '§2.1 Straight-Through Processing (STP) Limits',
    effectiveDate: '2026-01-15',
    ownerDept: 'Claims',
    classification: 'L2 INTERNAL',
    domainTags: ['claims', 'catastrophe', 'stp', 'thresholds', 'motor', 'flood'],
    content:
      'Standard motor and residential property claims below EUR 15,000 qualify for Straight-Through Processing (STP) provided automated telematics or satellite verification confidence exceeds 0.92. Claims between EUR 15,000 and EUR 75,000 require Tier-2 senior adjuster sign-off within 48 business hours. During declared CatNat (Catastrophe Naturelle) flood surges, emergency advance payouts up to EUR 8,500 may be disbursed within 24 hours upon aerial polygon validation.',
    acl: {
      minClearance: 2,
      allowedDepartments: ['Claims', 'Underwriting', 'Actuarial', 'Legal & Compliance'],
      allowedRegions: ['EU-FR', 'EU-GROUP'],
      allowAuditOverride: true,
      containsPii: false,
    },
  },
  {
    id: 'CLM-402-C2',
    docId: 'POL-CLM-402',
    docTitle: 'Motor & Catastrophe Claims Handling Playbook',
    section: '§4.3 Mandatory SIU Fraud Escalation Triggers',
    effectiveDate: '2026-01-15',
    ownerDept: 'Claims',
    classification: 'L2 INTERNAL',
    domainTags: ['claims', 'fraud', 'siu', 'escalation', 'pii', 'investigation'],
    content:
      'Adjusters must escalate any claim to the Special Investigations Unit (SIU) when three or more anomaly indicators fire: policy inception within 45 days of loss, conflicting repair shop invoices, or shared beneficiary IBAN across unrelated policies. Recent calibration case POL-FR-884120 (claimant Henri Lemaire, payout IBAN FR7630006000011234567890189) demonstrated a 68% reduction in leakage when escalated prior to provisional disbursement.',
    acl: {
      minClearance: 2,
      allowedDepartments: ['Claims', 'Underwriting', 'Legal & Compliance'],
      allowedRegions: ['EU-FR', 'EU-GROUP'],
      allowAuditOverride: true,
      containsPii: true,
      piiSpans: [
        {
          text: 'POL-FR-884120',
          category: 'PII_POLICY_ID',
          replacement: '[REDACTED:POLICY_ID]',
        },
        {
          text: 'Henri Lemaire',
          category: 'PII_NAME',
          replacement: '[REDACTED:PII_NAME]',
        },
        {
          text: 'FR7630006000011234567890189',
          category: 'PII_IBAN',
          replacement: '[REDACTED:IBAN]',
        },
      ],
    },
  },
  {
    id: 'CLM-402-C3',
    docId: 'POL-CLM-402',
    docTitle: 'Motor & Catastrophe Claims Handling Playbook',
    section: '§5.2 Large-Loss Authority & Bodily Injury Escalation',
    effectiveDate: '2026-01-15',
    ownerDept: 'Claims',
    classification: 'L2 INTERNAL',
    domainTags: ['claims', 'bodily-injury', 'authority', 'large-loss', 'litigation'],
    content:
      'Any bodily injury or commercial liability claim with incurred reserve projections exceeding EUR 250,000 triggers mandatory Large-Loss Committee review within 5 business days. Reserve revisions above EUR 500,000 must be co-signed by Actuarial Reserving and notified to the Excess-of-Loss (XoL) catastrophe reinsurance desk under treaty reporting clauses.',
    acl: {
      minClearance: 2,
      allowedDepartments: ['Claims', 'Actuarial', 'Underwriting', 'Legal & Compliance'],
      allowedRegions: ['EU-FR', 'EU-GROUP'],
      allowAuditOverride: true,
      containsPii: false,
    },
  },

  // 2. ACT-RES-2026-Q3 — Q3 IBNR Reserve Adequacy & Mortality Shock Memo (L3)
  {
    id: 'ACT-RES-C1',
    docId: 'ACT-RES-2026-Q3',
    docTitle: 'Q3 2026 IBNR Reserve Adequacy & Catastrophe Buffer Memo',
    section: '§1.2 Adverse Development Buffer & Severity Inflation',
    effectiveDate: '2026-09-28',
    ownerDept: 'Actuarial',
    classification: 'L3 CONFIDENTIAL',
    domainTags: ['actuarial', 'ibnr', 'reserves', 'catastrophe', 'capital', 'inflation'],
    content:
      'Following Q3 hail and riverine flood events across southern France, Actuarial Reserving recommends increasing the Incurred But Not Reported (IBNR) catastrophe buffer by EUR 42.8M to absorb 9.4% automotive parts inflation and delayed bodily-injury reporting tails. Unallocated Loss Adjustment Expenses (ULAE) are revised upward by 65 bps across the EU-FR motor book.',
    acl: {
      minClearance: 3,
      allowedDepartments: ['Actuarial', 'Legal & Compliance'],
      allowedRegions: ['EU-GROUP', 'EU-FR'],
      allowAuditOverride: true,
      containsPii: false,
    },
  },
  {
    id: 'ACT-RES-C2',
    docId: 'ACT-RES-2026-Q3',
    docTitle: 'Q3 2026 IBNR Reserve Adequacy & Catastrophe Buffer Memo',
    section: '§3.1 Solvency II SCR Sensitivity & EIOPA Curve Stress',
    effectiveDate: '2026-09-28',
    ownerDept: 'Actuarial',
    classification: 'L3 CONFIDENTIAL',
    domainTags: ['actuarial', 'solvency-ii', 'scr', 'eiopa', 'capital', 'stress-test'],
    content:
      'Under a -100 bps parallel shift in the EIOPA risk-free yield curve combined with a 1-in-200 year windstorm shock, the group Solvency Capital Requirement (SCR) coverage ratio declines by 19 percentage points from 214% to 195%, remaining comfortably above the internal 170% management risk appetite floor without requiring subordinated Tier-2 debt issuance.',
    acl: {
      minClearance: 3,
      allowedDepartments: ['Actuarial', 'Legal & Compliance'],
      allowedRegions: ['EU-GROUP'],
      requireAttributes: ['solvencyCommittee'],
      allowAuditOverride: true,
      containsPii: false,
    },
  },

  // 3. FIN-REINS-11 — Catastrophe Reinsurance Treaty Structure (L3)
  {
    id: 'REINS-11-C1',
    docId: 'FIN-REINS-11',
    docTitle: '2026 Catastrophe Reinsurance Treaty & XoL Attachment Schedule',
    section: '§2.0 Per-Occurrence Retention & Layer Exhaustion',
    effectiveDate: '2026-01-01',
    ownerDept: 'Actuarial',
    classification: 'L3 CONFIDENTIAL',
    domainTags: ['reinsurance', 'catastrophe', 'xol', 'retention', 'treaty', 'risk-transfer'],
    content:
      'The 2026 European Catastrophe Excess-of-Loss (XoL) treaty establishes a net per-occurrence retention of EUR 120M before Layer 1 attaches (EUR 180M xs EUR 120M, placed 100% with AA- rated reinsurers). Layer 2 extends catastrophe protection up to EUR 570M total occurrence limit with a single mandatory reinstatement at 100% pro-rata premium.',
    acl: {
      minClearance: 3,
      allowedDepartments: ['Actuarial', 'Underwriting', 'Legal & Compliance'],
      allowedRegions: ['EU-FR', 'EU-GROUP'],
      allowAuditOverride: true,
      containsPii: false,
    },
  },
  {
    id: 'REINS-11-C2',
    docId: 'FIN-REINS-11',
    docTitle: '2026 Catastrophe Reinsurance Treaty & XoL Attachment Schedule',
    section: '§4.4 Counterparty Default & Collateral Triggers',
    effectiveDate: '2026-01-01',
    ownerDept: 'Actuarial',
    classification: 'L3 CONFIDENTIAL',
    domainTags: ['reinsurance', 'counterparty', 'collateral', 'solvency-ii', 'credit-risk'],
    content:
      'If any participating panel reinsurer suffers a rating downgrade below S&P A- or A.M. Best A-, collateralization via irrevocable Letters of Credit (LoC) equal to 105% of ceded technical provisions is triggered within 15 business days to preserve Solvency II counterparty default capital relief.',
    acl: {
      minClearance: 3,
      allowedDepartments: ['Actuarial', 'Underwriting', 'Legal & Compliance'],
      allowedRegions: ['EU-FR', 'EU-GROUP'],
      allowAuditOverride: true,
      containsPii: false,
    },
  },

  // 4. UW-PRICING-09 — Commercial Cyber & Fleet Underwriting Guidelines (L3)
  {
    id: 'UW-09-C1',
    docId: 'UW-PRICING-09',
    docTitle: 'Commercial Cyber & Fleet Underwriting Guidelines',
    section: '§1.4 Cyber Ransomware Sub-Limits & Mandatory Controls',
    effectiveDate: '2026-03-10',
    ownerDept: 'Underwriting',
    classification: 'L3 CONFIDENTIAL',
    domainTags: ['underwriting', 'cyber', 'ransomware', 'mfa', 'pricing', 'loss-ratio'],
    content:
      'Commercial cyber policies with limits above EUR 5M cannot be bound without verified phishing-resistant Multi-Factor Authentication (MFA), immutable offline backups tested quarterly, and Endpoint Detection and Response (EDR) coverage exceeding 95% of endpoints. Ransomware extortion is capped at a 50% sub-limit unless the insured maintains SOC2 Type II or ISO 27001 certification.',
    acl: {
      minClearance: 3,
      allowedDepartments: ['Underwriting', 'Actuarial', 'Legal & Compliance'],
      allowedRegions: ['EU-FR', 'EU-GROUP'],
      allowAuditOverride: true,
      containsPii: false,
    },
  },
  {
    id: 'UW-09-C2',
    docId: 'UW-PRICING-09',
    docTitle: 'Commercial Cyber & Fleet Underwriting Guidelines',
    section: '§3.2 Commercial Fleet Target Loss Ratio & Telematics Credits',
    effectiveDate: '2026-03-10',
    ownerDept: 'Underwriting',
    classification: 'L3 CONFIDENTIAL',
    domainTags: ['underwriting', 'fleet', 'pricing', 'loss-ratio', 'telematics', 'margin'],
    content:
      'Commercial motor fleet accounts must target a technical loss ratio at or below 58% and a combined ratio below 94%. Fleets deploying continuous ADAS/telematics scoring with harsh-braking rates in the bottom quartile qualify for up to a 12% technical rate credit, whereas accounts exceeding 72% three-year burning cost require non-renewal or a mandatory 20% deductible increase.',
    acl: {
      minClearance: 3,
      allowedDepartments: ['Underwriting', 'Actuarial'],
      allowedRegions: ['EU-FR', 'EU-GROUP'],
      allowAuditOverride: true,
      containsPii: false,
    },
  },

  // 5. CLM-SIU-881 — Special Investigations Unit (SIU) Fraud Ring Dossier (L4 Restricted + PII)
  {
    id: 'SIU-881-C1',
    docId: 'CLM-SIU-881',
    docTitle: 'SIU Active Investigation: Organized Staged Collision Network (Op. Rhone)',
    section: '§1.1 Ring Topology & Suspect Identifiers',
    effectiveDate: '2026-10-04',
    ownerDept: 'Legal & Compliance',
    classification: 'L4 RESTRICTED',
    domainTags: ['siu', 'fraud', 'investigation', 'claims', 'pii', 'litigation', 'criminal'],
    content:
      'Operation Rhone tracks an organized staged-collision ring across Lyon and Marseille linked to 19 suspicious bodily-injury claims totaling EUR 1.42M in reserved exposure. Primary coordinator Karim Benjelloun (contact +33 6 44 19 82 05, vehicle plate GD-419-TZ) submitted coordinated whiplash certificates through two collusive garages and routed settlement disbursements to account FR7610096000409988776655432.',
    acl: {
      minClearance: 4,
      allowedDepartments: ['Legal & Compliance'],
      allowedRegions: ['EU-FR', 'EU-GROUP'],
      allowAuditOverride: true,
      containsPii: true,
      piiSpans: [
        {
          text: 'Karim Benjelloun',
          category: 'PII_NAME',
          replacement: '[REDACTED:PII_NAME]',
        },
        {
          text: '+33 6 44 19 82 05',
          category: 'PII_PHONE',
          replacement: '[REDACTED:PHONE]',
        },
        {
          text: 'GD-419-TZ',
          category: 'PII_VEHICLE',
          replacement: '[REDACTED:PLATE]',
        },
        {
          text: 'FR7610096000409988776655432',
          category: 'PII_IBAN',
          replacement: '[REDACTED:IBAN]',
        },
      ],
    },
  },
  {
    id: 'SIU-881-C2',
    docId: 'CLM-SIU-881',
    docTitle: 'SIU Active Investigation: Organized Staged Collision Network (Op. Rhone)',
    section: '§2.4 Criminal Referral & Payment Freeze Directive',
    effectiveDate: '2026-10-04',
    ownerDept: 'Legal & Compliance',
    classification: 'L4 RESTRICTED',
    domainTags: ['siu', 'fraud', 'freeze', 'criminal-referral', 'claims', 'compliance'],
    content:
      'Effective immediately, Legal & Compliance has placed a silent payment hold on all linked dossiers pending referral to the Parquet de Lyon under Article 313-1 of the French Penal Code. Frontline claims handlers must not tip off claimants or disclose SIU referral status; inbound status inquiries must be routed to Legal Hold Desk queue LH-409.',
    acl: {
      minClearance: 4,
      allowedDepartments: ['Legal & Compliance'],
      allowedRegions: ['EU-FR', 'EU-GROUP'],
      allowAuditOverride: true,
      containsPii: false,
    },
  },

  // 6. DORA-ICT-014 — DORA Operational Resilience & ICT Concentration Policy (L2 + External Audit Scoped)
  {
    id: 'DORA-014-C1',
    docId: 'DORA-ICT-014',
    docTitle: 'DORA Digital Operational Resilience & ICT Risk Standard',
    section: '§2.1 Tier-0 Critical Business Service RTO & RPO Objectives',
    effectiveDate: '2026-01-17',
    ownerDept: 'Legal & Compliance',
    classification: 'L2 INTERNAL',
    domainTags: ['dora', 'resilience', 'ict', 'rto', 'rpo', 'compliance', 'audit'],
    content:
      'Under EU Regulation 2022/2554 (DORA), all Tier-0 insurance core systems (policy administration, catastrophe claims intake, and payment rails) must enforce a Recovery Time Objective (RTO) <= 4 hours and Recovery Point Objective (RPO) <= 15 minutes across active-active EU sovereign regions. Failover drills must be executed semi-annually with immutable telemetry logs retained for 5 years for ACPR inspection.',
    acl: {
      minClearance: 2,
      allowedDepartments: ['Claims', 'Underwriting', 'Actuarial', 'Legal & Compliance'],
      allowedRegions: ['EU-FR', 'EU-GROUP'],
      allowAuditOverride: true,
      externalDossierTag: 'DORA-CTRL',
      containsPii: false,
    },
  },
  {
    id: 'DORA-014-C2',
    docId: 'DORA-ICT-014',
    docTitle: 'DORA Digital Operational Resilience & ICT Third-Party Concentration Policy',
    section: '§5.3 Critical Third-Party ICT Vendor Exit & Concentration Caps',
    effectiveDate: '2026-01-17',
    ownerDept: 'Legal & Compliance',
    classification: 'L2 INTERNAL',
    domainTags: ['dora', 'vendor', 'cloud', 'concentration', 'exit-plan', 'ict', 'audit'],
    content:
      'No single hyperscaler or third-party AI inference provider may host more than 65% of Tier-0 policy and claims workloads without an audited multi-cloud portability blueprint. Contracts with Critical Third-Party Providers (CTPPs) must include DORA Art. 30 termination rights, 180-day transition assistance SLAs, and unrestricted regulator audit access.',
    acl: {
      minClearance: 2,
      allowedDepartments: ['Claims', 'Underwriting', 'Actuarial', 'Legal & Compliance'],
      allowedRegions: ['EU-FR', 'EU-GROUP'],
      allowAuditOverride: true,
      externalDossierTag: 'DORA-CTRL',
      containsPii: false,
    },
  },
  {
    id: 'DORA-014-C3',
    docId: 'DORA-ICT-014',
    docTitle: 'DORA Digital Operational Resilience & ICT Risk Standard',
    section: '§6.1 Major ICT Incident Reporting Timeline to ACPR',
    effectiveDate: '2026-01-17',
    ownerDept: 'Legal & Compliance',
    classification: 'L1 PUBLIC',
    domainTags: ['dora', 'incident', 'reporting', 'acpr', 'regulator', 'sla'],
    content:
      'Major ICT-related incidents meeting DORA materiality thresholds must be reported to the ACPR through a three-stage cadence: an initial notification within 4 hours of classification (and no later than 24 hours from detection), an intermediate root-cause update within 72 hours, and a final post-mortem report within 1 month.',
    acl: {
      minClearance: 1,
      allowedDepartments: ['Claims', 'Underwriting', 'Actuarial', 'Legal & Compliance', 'External Audit'],
      allowedRegions: ['EU-FR', 'EU-GROUP', 'GLOBAL'],
      allowAuditOverride: true,
      externalDossierTag: 'DORA-CTRL',
      containsPii: false,
    },
  },

  // 7. SOLV-II-SFCR-2026 — Solvency II SFCR Executive Extract (L1 Public / Scoped Audit)
  {
    id: 'SOLV-26-C1',
    docId: 'SOLV-II-SFCR-2026',
    docTitle: 'Solvency & Financial Condition Report (SFCR) — FY2026 Extract',
    section: '§1.1 Capital Adequacy & SCR / MCR Coverage Ratios',
    effectiveDate: '2026-04-30',
    ownerDept: 'Actuarial',
    classification: 'L1 PUBLIC',
    domainTags: ['solvency-ii', 'sfcr', 'scr', 'mcr', 'capital', 'audit', 'acpr'],
    content:
      'As of Q2 2026, Eligible Own Funds to cover the Solvency Capital Requirement (SCR) stood at EUR 6.84B against an SCR of EUR 3.20B, yielding a statutory SCR coverage ratio of 214% (vs. 100% regulatory minimum). Minimum Capital Requirement (MCR) coverage reached 512%, with 89% of eligible own funds classified as unrestricted Tier-1 core equity.',
    acl: {
      minClearance: 1,
      allowedDepartments: ['Claims', 'Underwriting', 'Actuarial', 'Legal & Compliance', 'External Audit'],
      allowedRegions: ['EU-FR', 'EU-GROUP', 'GLOBAL'],
      allowAuditOverride: true,
      externalDossierTag: 'SOLVENCY-2026',
      containsPii: false,
    },
  },
  {
    id: 'SOLV-26-C2',
    docId: 'SOLV-II-SFCR-2026',
    docTitle: 'Solvency & Financial Condition Report (SFCR) — FY2026 Extract',
    section: '§3.4 Governance System & Internal Model Validation',
    effectiveDate: '2026-04-30',
    ownerDept: 'Actuarial',
    classification: 'L1 PUBLIC',
    domainTags: ['solvency-ii', 'governance', 'internal-model', 'validation', 'audit', 'orsa'],
    content:
      'The Partial Internal Model (PIM) covering non-life catastrophe and market risk modules undergoes annual independent validation overseen by the Risk Committee and reviewed by the ACPR. Own Risk and Solvency Assessment (ORSA) projections incorporate 3-year climate physical-risk scenarios aligned with NGFS Net Zero and Delayed Transition pathways.',
    acl: {
      minClearance: 1,
      allowedDepartments: ['Claims', 'Underwriting', 'Actuarial', 'Legal & Compliance', 'External Audit'],
      allowedRegions: ['EU-FR', 'EU-GROUP', 'GLOBAL'],
      allowAuditOverride: true,
      externalDossierTag: 'SOLVENCY-2026',
      containsPii: false,
    },
  },

  // 8. COMP-GDPR-19 — GDPR Art. 22 & EU AI Act Explainability Controls (L2/L3)
  {
    id: 'GDPR-19-C1',
    docId: 'COMP-GDPR-19',
    docTitle: 'GDPR Art. 22 & EU AI Act High-Risk Insurance Governance',
    section: '§2.2 Automated Claims & Pricing Decision Human-in-the-Loop Mandate',
    effectiveDate: '2026-02-12',
    ownerDept: 'Legal & Compliance',
    classification: 'L2 INTERNAL',
    domainTags: ['gdpr', 'ai-act', 'explainability', 'hitl', 'automated-decision', 'claims', 'underwriting'],
    content:
      'In accordance with GDPR Article 22 and EU AI Act Annex III (high-risk risk-assessment and pricing in health/life insurance), no automated model or LLM agent may issue a final claim denial or policy cancellation without human-in-the-loop (HITL) review. Policyholders retain the right to obtain meaningful logic explanations and contest automated risk-scoring outcomes within 30 days.',
    acl: {
      minClearance: 2,
      allowedDepartments: ['Claims', 'Underwriting', 'Actuarial', 'Legal & Compliance'],
      allowedRegions: ['EU-FR', 'EU-GROUP'],
      allowAuditOverride: true,
      containsPii: false,
    },
  },
  {
    id: 'GDPR-19-C2',
    docId: 'COMP-GDPR-19',
    docTitle: 'GDPR Art. 22 & EU AI Act High-Risk Insurance Governance',
    section: '§4.1 PII Minimization & Retention Exceptions in RAG Indexes',
    effectiveDate: '2026-02-12',
    ownerDept: 'Legal & Compliance',
    classification: 'L3 CONFIDENTIAL',
    domainTags: ['gdpr', 'pii', 'rag', 'redaction', 'privacy', 'dpo', 'retention'],
    content:
      'Enterprise vector indexes ingesting claims correspondence must tag every chunk with document-level ACL metadata and PII entity spans at ingestion time. Policyholder identifiers (full names, IBANs, license plates, health codes) must be redacted dynamically at retrieval time for any principal lacking explicit unmasked DPO clearance; audit logs of unmasked access (e.g. DPO review of case POL-FR-772901 / Sophie Delmas) are retained for 36 months.',
    acl: {
      minClearance: 3,
      allowedDepartments: ['Legal & Compliance', 'Underwriting', 'Actuarial'],
      allowedRegions: ['EU-FR', 'EU-GROUP'],
      allowAuditOverride: true,
      containsPii: true,
      piiSpans: [
        {
          text: 'POL-FR-772901',
          category: 'PII_POLICY_ID',
          replacement: '[REDACTED:POLICY_ID]',
        },
        {
          text: 'Sophie Delmas',
          category: 'PII_NAME',
          replacement: '[REDACTED:PII_NAME]',
        },
      ],
    },
  },

  // 9. SEC-AI-003 — Enterprise LLM & RAG Security Standard (L2)
  {
    id: 'SEC-AI-C1',
    docId: 'SEC-AI-003',
    docTitle: 'Enterprise LLM & Zero-Leakage RAG Architecture Standard',
    section: '§3.1 Mandatory Pre-Filter Security Trimming in Hybrid Search',
    effectiveDate: '2026-05-01',
    ownerDept: 'Legal & Compliance',
    classification: 'L2 INTERNAL',
    domainTags: ['rag', 'security', 'acl', 'rbac', 'pre-filter', 'hybrid-search', 'llm', 'zero-leakage'],
    content:
      'Production RAG pipelines MUST enforce RBAC and ABAC permission filters inside the retrieval layer (pre-filter security trimming) rather than post-filtering Top-K results after vector search. Post-filtering induces recall collapse when unauthorized high-scoring documents saturate Top-K slots and risks prompt-injection leakage if ACL enforcement is deferred to application orchestration.',
    acl: {
      minClearance: 2,
      allowedDepartments: ['Claims', 'Underwriting', 'Actuarial', 'Legal & Compliance'],
      allowedRegions: ['EU-FR', 'EU-GROUP', 'GLOBAL'],
      allowAuditOverride: true,
      externalDossierTag: 'DORA-CTRL',
      containsPii: false,
    },
  },
  {
    id: 'SEC-AI-C2',
    docId: 'SEC-AI-003',
    docTitle: 'Enterprise LLM & Zero-Leakage RAG Architecture Standard',
    section: '§4.2 Inline Citation Grounding & Hallucination Gate',
    effectiveDate: '2026-05-01',
    ownerDept: 'Legal & Compliance',
    classification: 'L2 INTERNAL',
    domainTags: ['rag', 'citations', 'grounding', 'verification', 'llm', 'audit'],
    content:
      'All synthesized enterprise answers must attach deterministic inline citations mapped to verified chunk IDs and effective document versions. Responses with zero authorized supporting chunks must fail closed with an explicit ACL refusal rather than falling back to parametric model memory.',
    acl: {
      minClearance: 2,
      allowedDepartments: ['Claims', 'Underwriting', 'Actuarial', 'Legal & Compliance'],
      allowedRegions: ['EU-FR', 'EU-GROUP', 'GLOBAL'],
      allowAuditOverride: true,
      containsPii: false,
    },
  },

  // 10. BRD-MNA-07 — Project Helios: Board M&A Acquisition Memo (L4 + ABAC mnaCleared wall!)
  {
    id: 'MNA-07-C1',
    docId: 'BRD-MNA-07',
    docTitle: 'Project Helios — Confidential Bancassurance Acquisition Pricing Memo',
    section: '§1.1 Non-Binding Offer Valuation & Synergy Target',
    effectiveDate: '2026-10-18',
    ownerDept: 'Executive & M&A',
    classification: 'L4 RESTRICTED',
    domainTags: ['mna', 'acquisition', 'helios', 'valuation', 'board', 'confidential', 'capital'],
    content:
      'The Executive Board authorized a non-binding indicative offer of EUR 1.85B (11.4x forward P/E) to acquire Iberian bancassurance subsidiary Helios Seguros, targeting EUR 145M in annual run-rate cost and distribution synergies by FY2029. Transaction financing combines EUR 1.1B internal cash liquidity with a EUR 750M Tier-2 subordinated bond issue.',
    acl: {
      minClearance: 4,
      allowedDepartments: ['Executive & M&A'],
      allowedRegions: ['EU-GROUP'],
      requireAttributes: ['mnaCleared'],
      allowAuditOverride: false,
      containsPii: false,
    },
  },
  {
    id: 'MNA-07-C2',
    docId: 'BRD-MNA-07',
    docTitle: 'Project Helios — Confidential Bancassurance Acquisition Pricing Memo',
    section: '§3.2 Regulatory Wall-Crossing & Insider Trading Restriction',
    effectiveDate: '2026-10-18',
    ownerDept: 'Executive & M&A',
    classification: 'L4 RESTRICTED',
    domainTags: ['mna', 'helios', 'insider', 'mar', 'wall-crossing', 'compliance', 'board'],
    content:
      'Under EU Market Abuse Regulation (MAR), Project Helios constitutes Material Non-Public Information (MNPI). Access is strictly isolated behind an ABAC wall (`mnaCleared == true`) that cannot be bypassed by standard Compliance audit overrides until formal AMF disclosure and wall-crossing attestation are logged.',
    acl: {
      minClearance: 4,
      allowedDepartments: ['Executive & M&A'],
      allowedRegions: ['EU-GROUP'],
      requireAttributes: ['mnaCleared'],
      allowAuditOverride: false,
      containsPii: false,
    },
  },
];
