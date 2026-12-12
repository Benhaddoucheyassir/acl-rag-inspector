# acl-rag-inspector

Interactive enterprise workbench for inspecting **Permission-Aware (RBAC/ABAC) Retrieval**, **Hybrid BM25 + Dense Semantic Search**, **Dynamic PII Field Redaction**, and **Verified Inline Citations** over a regulated financial & insurance governance corpus.

**Live Production Workbench:** https://acl-rag-inspector.vercel.app  
*(Zero API keys required — deterministic hybrid retrieval, policy decision engine, and citation verification execute client-side with sub-millisecond telemetry.)*

---

## Problem

Enterprise RAG deployments in regulated environments (Solvency II, DORA, GDPR Art. 22, MAR insider rules) routinely fail production security reviews for three structural reasons:

1. **Cross-Boundary Leakage:** Naive vector indexes flatten clearance tiers (`L1`–`L4`), departmental silos, regional residency scopes, and non-overridable ABAC walls (e.g., MNPI/M&A deals) into a single retrieval space.
2. **Post-Filter Recall Collapse:** Enforcing ACL checks *after* fetching global Top-K candidates causes silent context starvation when unauthorized high-scoring chunks saturate Top-K slots—degrading answer quality or tempting teams to fall back to ungrounded model memory.
3. **Opaque Enforcement & Unmasked PII:** Even when access is granted to an operational dossier, policyholder identifiers (names, IBANs, policy IDs, license plates) must be dynamically redacted per principal clearance, with auditable policy traces and deterministic citation provenance.

---

## System Architecture

```text
Query + Active Principal (Role, Clearance L1–L4, Dept, Region, ABAC Claims)
   │
   ├──► [1] Domain Tokenizer & Acronym Normalizer (solvency-ii, ibnr, xol, dora, art22)
   │
   ├──► [2] Hybrid Retrieval Scorer
   │         ├── Okapi BM25 (k1=1.5, b=0.75) with per-term TF/IDF attribution
   │         └── Deterministic 64-d Dense Semantic Projection (14 concept axes + 48 subword trigram dims)
   │         ──► Fusion: Weighted Linear (α ∈ [0,1]) or Reciprocal Rank Fusion (RRF, k=20)
   │
   ├──► [3] RBAC / ABAC Policy Decision Point (PDP)
   │         ├── External Isolation Gate (deny-by-default unless L1 or scoped dossier grant)
   │         ├── Non-Overridable ABAC Walls (e.g., MAR mnaCleared MNPI isolation)
   │         ├── Clearance Hierarchy (L1–L4), Department Boundaries & Audit Override
   │         ├── Regional Residency Scope (EU-FR / EU-GROUP / GLOBAL)
   │         └── Dynamic Field-Level PII Redaction → Verdict: ALLOW | REDACT | DENY
   │
   ├──► [4] Retrieval Strategy Gate
   │         ├── Pre-Filter Security Trimming (preserves Top-K authorized recall)
   │         └── Post-Filter Comparison Mode (exposes Top-K slot waste & recall drop %)
   │
   └──► [5] Grounded Extractive Synthesizer & Zero-Leakage Verifier
             ├── Extracts supporting spans exclusively from ALLOW / REDACT context chunks
             ├── Emits clickable inline citations [1..N] mapped to chunk provenance
             └── Fails closed with explicit REFUSED_ACL verdict when 0 chunks are authorized
```

---

## Key Capabilities

- **Live Role Switching (`1`–`5`):** Instantly switch across 5 realistic personas (*Claims Adjuster L2*, *Lead Underwriter L3*, *Principal Risk Actuary L3*, *Chief Compliance & DPO L4*, *External ACPR Auditor L1*) and observe retrieval, redaction, and citations update in real time.
- **What-If ABAC Policy Simulator:** Toggle live principal claims (`pii_masked`, `mna_cleared`, `audit_override`) to test policy boundaries—such as verifying that Compliance `audit_override` cannot bypass the EU MAR insider wall on *Project Helios*.
- **Pre-Filter vs. Post-Filter Recall Diagnostics:** Switch strategies live to quantify Top-K context starvation (`recallDropPct`) when high-scoring unauthorized chunks consume retrieval slots.
- **Hybrid Scoring Decomposition:** Tune semantic/lexical balance (`α` slider) or toggle between **Linear Fusion** and **RRF**, inspecting per-term BM25 TF/IDF contributions, activated semantic concept axes, and rank shifts per chunk.
- **Forensic PDP Rule Trace & Cross-Role Matrix:** Inspect every predicate checked per chunk (`PASS`, `FAIL`, `MASK`, `OVERRIDE`) and view a 5-role side-by-side ACL matrix for the active query.

---

## Key Engineering Trade-Offs

| Decision | Choice Made | Trade-Off & Production Equivalent |
| :--- | :--- | :--- |
| **Zero-Key Dense Embeddings** | 64-dim deterministic ontology + hashed subword trigram vectors | Guarantees reproducible, instant zero-key demo execution and interpretable concept axes; production swaps in domain-tuned dense encoders (`bge-m3` / `text-embedding-3-large`) stored in Qdrant or pgvector with payload-indexed ACL filters. |
| **Policy Decision Point (PDP)** | Pure functional RBAC/ABAC evaluator with ordered rule tracing | Deterministic and unit-tested (`14/14` Vitest assertions including full principal × preset zero-leakage sweeps); production backs the same contract with OPA/Rego or Zanzibar/OpenFGA relationship graphs. |
| **Extractive Grounding vs. LLM Generation** | Deterministic sentence-level extractive synthesis with fail-closed refusal | Eliminates hallucination risk and API latency in the interactive workbench while proving strict citation provenance (`0` denied tokens in context); production pairs the identical pre-filtered context window with constrained citation-verified LLM decoding. |
| **Field-Level PII Redaction** | Span-level masking at retrieval time (`effectiveContent`) | Keeps raw chunks intact for cleared DPO roles while guaranteeing masked principals never expose raw PII to downstream prompt assembly. |

---

## Local Development & Verification

```bash
npm install
npm run test        # Run Vitest suite (hybrid scoring, PDP rules, zero-leakage invariants)
npm run typecheck   # Strict TypeScript check
npm run build       # Verify production Next.js build
npm run dev         # Start local workbench on http://localhost:3000
```
