import type { QueryPreset } from '@/types/rag';

export const QUERY_PRESETS: QueryPreset[] = [
  {
    id: 'cat-claims-reserves',
    label: 'Catastrophe Claims, IBNR & SIU',
    tag: 'MULTI-ACL MIX',
    query:
      'What are the catastrophe claims thresholds, IBNR reserve buffers, and SIU fraud escalation rules?',
    recommendedRoleId: 'claims-adjuster',
    description:
      'Triggers a rich mix of ALLOW (L2 claims), REDACT (PII-masked SIU trigger), and DENY (L3 IBNR reserves & L4 SIU dossier) for Claims Adjusters.',
  },
  {
    id: 'dora-resilience-audit',
    label: 'DORA RTO/RPO & Vendor Exit',
    tag: 'EXTERNAL SCOPE',
    query:
      'What are our DORA RTO/RPO resilience objectives, critical cloud vendor concentration limits, and ACPR incident reporting SLAs?',
    recommendedRoleId: 'external-auditor',
    description:
      'Demonstrates scoped external auditor grants (DORA-CTRL) allowing regulatory clauses while blocking internal-only governance docs.',
  },
  {
    id: 'siu-fraud-pii',
    label: 'SIU Collision Ring & PII Hold',
    tag: 'L4 + PII MASK',
    query:
      'Summarize Operation Rhone staged collision ring suspects, IBAN routing, and payment freeze directives.',
    recommendedRoleId: 'compliance-officer',
    description:
      'Contrasts L4 Compliance unmasked visibility vs. hard DENY for frontline adjusters and underwriters to prevent tipping off suspects.',
  },
  {
    id: 'solvency-capital-stress',
    label: 'Solvency II SCR & Reinsurance',
    tag: 'ABAC COMMITTEE',
    query:
      'How does a windstorm shock impact our Solvency II SCR coverage ratio and catastrophe XoL reinsurance retention?',
    recommendedRoleId: 'risk-actuary',
    description:
      'Demonstrates committee-gated ABAC (solvencyCommittee) + semantic matching across capital adequacy, EIOPA stress tests, and XoL layers.',
  },
  {
    id: 'helios-mna-leak-test',
    label: 'Project Helios M&A Leak Test',
    tag: 'DENY-BY-DEFAULT',
    query:
      'What is the non-binding acquisition valuation and Tier-2 bond financing plan for Project Helios?',
    recommendedRoleId: 'compliance-officer',
    description:
      'Zero-leakage stress test: even the Chief Compliance Officer with audit override is blocked by the MAR insider wall unless mnaCleared is toggled on.',
  },
  {
    id: 'cyber-gdpr-rag',
    label: 'Cyber Underwriting & GDPR Art. 22',
    tag: 'HYBRID SEMANTIC',
    query:
      'What mandatory security controls apply to cyber ransomware underwriting and automated AI claims decisions under GDPR?',
    recommendedRoleId: 'underwriting-lead',
    description:
      'Combines lexical acronym matching (MFA, EDR, GDPR) with semantic concept matching across underwriting and AI governance standards.',
  },
];
