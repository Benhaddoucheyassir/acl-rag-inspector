import type { Principal } from '@/types/rag';

export const ENTERPRISE_PRINCIPALS: Principal[] = [
  {
    id: 'claims-adjuster',
    name: 'Clara Moreau',
    roleTitle: 'Senior Claims Adjuster',
    shortLabel: 'Claims Adjuster',
    department: 'Claims',
    clearanceLevel: 2,
    region: 'EU-FR',
    scopedDossiers: [],
    attributes: {
      piiMasked: true,
      mnaCleared: false,
      auditOverride: false,
      solvencyCommittee: false,
      external: false,
    },
    description:
      'Frontline motor & catastrophe claims handler (EU-FR). L2 Internal clearance with mandatory PII field masking on investigative dossiers.',
    shortcutKey: '1',
  },
  {
    id: 'underwriting-lead',
    name: 'Marc Delacroix',
    roleTitle: 'Lead Commercial Underwriter',
    shortLabel: 'Underwriting',
    department: 'Underwriting',
    clearanceLevel: 3,
    region: 'EU-FR',
    scopedDossiers: [],
    attributes: {
      piiMasked: false,
      mnaCleared: false,
      auditOverride: false,
      solvencyCommittee: false,
      external: false,
    },
    description:
      'Commercial cyber, fleet & property pricing authority. L3 Confidential access to underwriting guidelines and treaty retention structures.',
    shortcutKey: '2',
  },
  {
    id: 'risk-actuary',
    name: 'Nadia Benali',
    roleTitle: 'Principal Risk Actuary',
    shortLabel: 'Risk Actuary',
    department: 'Actuarial',
    clearanceLevel: 3,
    region: 'EU-GROUP',
    scopedDossiers: ['SOLVENCY-2026'],
    attributes: {
      piiMasked: true,
      mnaCleared: false,
      auditOverride: false,
      solvencyCommittee: true,
      external: false,
    },
    description:
      'Group Solvency II & IBNR reserving lead (EU-GROUP). Sees confidential actuarial & reinsurance data, but PII remains masked.',
    shortcutKey: '3',
  },
  {
    id: 'compliance-officer',
    name: 'Julien Vasseur',
    roleTitle: 'Chief Compliance & DPO',
    shortLabel: 'Compliance / DPO',
    department: 'Legal & Compliance',
    clearanceLevel: 4,
    region: 'EU-GROUP',
    scopedDossiers: ['SOLVENCY-2026', 'DORA-CTRL'],
    attributes: {
      piiMasked: false,
      mnaCleared: false,
      auditOverride: true,
      solvencyCommittee: true,
      external: false,
    },
    description:
      'L4 Restricted governance & GDPR Data Protection Officer. Holds audit override and unmasked SIU fraud access, but is walled off from M&A deals.',
    shortcutKey: '4',
  },
  {
    id: 'external-auditor',
    name: 'Sarah Lindqvist',
    roleTitle: 'External ACPR Auditor',
    shortLabel: 'External Auditor',
    department: 'External Audit',
    clearanceLevel: 1,
    region: 'EU-FR',
    scopedDossiers: ['SOLVENCY-2026', 'DORA-CTRL'],
    attributes: {
      piiMasked: true,
      mnaCleared: false,
      auditOverride: false,
      solvencyCommittee: false,
      external: true,
    },
    description:
      'Third-party statutory regulator (ACPR). Deny-by-default isolation: restricted strictly to L1 public extracts and explicitly granted audit dossiers.',
    shortcutKey: '5',
  },
];

export function getPrincipalById(id: string): Principal {
  return (
    ENTERPRISE_PRINCIPALS.find((p) => p.id === id) ?? ENTERPRISE_PRINCIPALS[0]
  );
}
