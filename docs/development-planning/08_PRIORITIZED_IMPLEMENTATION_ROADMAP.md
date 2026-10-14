# 08 — Prioritized Implementation Roadmap
## Client Feedback Reconciler: Phased Engineering Execution Plan

> **Document Status:** Multi-Phase Roadmap & Release Strategy  
> **Guiding Principle:** Ship incremental, verifiable value without regressing verified capabilities.  
> **Dependencies:** Each phase requires passing automated test gates before proceeding to the next.

---

## Roadmap Overview

```mermaid
timeline
    title Phased Engineering Roadmap
    Phase 0 : Truth Alignment & Baseline Hardening : Copy corrections : 25MB aggregate check : Commit local reliability
    Phase 1 : Evidence Integrity & Decision Ledger : Character span offsets : 6-state Decision Ledger : LocalStorage persistence : Undo stack
    Phase 2 : Clarification Polish & Multi-Format Export : Neutral tone refinement : Print PDF stylesheet : JSON backup/restore
    Phase 3 : Feedback Evolution & Round 2 Diffing : Multi-round sessions : Delta classification : Cumulative changelog
    Phase 4 : Exploratory Voice Review POC : Turn-based PTT query : Strict read-only boundary : Synchronized transcript
```

---

## Phase 0: Baseline Hardening & Product Truth Alignment
**Focus:** Eliminate discrepancies between code and copy; formalize local reliability work.  
**Timeline / Effort:** Immediate (Sprint 1) — Low risk, high value.

### Deliverables:
1. **Commit Local Reliability Work:** Stage and commit verified uncommitted modifications in `app/api/reconcile/route.ts`, `app/api/copilot/route.ts`, `app/page.tsx`, `lib/gemini.ts`, `lib/copilot/stream.ts`, and test files.
2. **Product Truth Alignment:** Update `/faq`, `/how-it-works`, `/why`, and `/limitations` to accurately describe:
   - Primary `gemini-flash-lite-latest` and failover `gemini-3.1-flash-lite` models.
   - Clarification of ephemeral operational telemetry logging vs zero marketing trackers.
3. **Aggregate Attachment Limit:** Add Zod `.refine()` rule in `lib/schemas/reconciliation.ts` enforcing `totalBytes <= 25 * 1024 * 1024`.

### Verification Gate:
- All 269 existing tests pass.
- New unit test for aggregate attachment size passes.
- Production build succeeds with 0 lint or TypeScript warnings.

---

## Phase 1: Evidence Integrity & Human Decision Ledger
**Focus:** Give users durable authority over feedback reconciliation with permanent local persistence.  
**Timeline / Effort:** Sprint 2 — Core product capability.

### Deliverables:
1. **Character Span Offsets:** Implement deterministic post-processing offset calculator in `lib/reconciliation/postProcessing.ts` to map quotes to `startOffset` and `endOffset`.
2. **Needs Source Review Badge:** Render visual indicator in UI when a quote deviates from raw text.
3. **Decision State Machine:** Create `lib/storage/types.ts` and `lib/storage/localStorageAdapter.ts` supporting the 6 decision states (`unreviewed`, `needs_clarification`, `human_decided`, `client_confirmed`, `reopened`, `dismissed_as_false_positive`).
4. **Interactive Decision Cards:** Upgrade `components/results/` cards with radio option pills, custom text override, rationale drawer, and revision undo.
5. **Bidirectional Highlighting:** Link finding cards to active highlighted spans in the workbench text editor.

### Verification Gate:
- Automated tests verifying all 6 state transitions and undo stack.
- Browser refresh test confirming decisions persist across page reloads.
- Schema migration test ensuring older stored sessions load safely.

---

## Phase 2: Clarification Refinement & Multi-Format Export
**Focus:** Streamline client communication and client-ready deliverables.  
**Timeline / Effort:** Sprint 3 — High client utility.

### Deliverables:
1. **Neutral Clarification Drafter:** Hardened prompt templates in `lib/copilot/` ensuring questions are collaborative and non-defensive.
2. **Outreach Drawer:** Integrated UI modal featuring copy-to-clipboard and Gmail compose deep linking.
3. **Print & PDF Stylesheet:** `@media print` rules stripping navigation and formatting clean client agreement documents.
4. **JSON Backup & Import:** Ability to export complete project state as a `.cfr.json` file and restore it into the workbench.

### Verification Gate:
- Export tests verifying Markdown, plain text, and JSON schemas.
- Visual print testing verifying that navigation chrome is hidden in print preview.

---

## Phase 3: Feedback Evolution & Multi-Round Session Diffing
**Focus:** Support asynchronous feedback iterations over project lifecycles.  
**Timeline / Effort:** Sprint 4 — Advanced intelligence.

### Deliverables:
1. **Session History Model:** Multi-run storage envelope tracking `runId`, `timestamp`, and `previousRunId`.
2. **Evolution Diff Engine:** Compares Round 2 against Round 1 to classify directives:
   - `resolved`: Previous contradiction settled.
   - `refined`: Instruction modified with new details.
   - `new_contradiction`: New conflict introduced.
   - `possibly_superseded`: Older instruction rendered obsolete.
3. **Cumulative Revision Brief:** Unified changelog aggregating all decisions across rounds.

### Verification Gate:
- Adversarial test fixtures simulating 3 rounds of messy client revisions.
- Invariant tests confirming that Round 1 decisions are never modified by Round 2 analysis.

---

## Phase 4: Exploratory Voice Review POC (Gated)
**Focus:** Hands-free briefing exploration under strict risk governance.  
**Timeline / Effort:** Post-v1.0 (Optional / Gated) — Requires explicit sign-off.

### Deliverables:
1. **Voice Query Endpoint:** `POST /api/voice/query` with short-lived session token auth.
2. **Turn-Based Push-to-Talk UI:** Microphone pill in workbench header with live visual feedback.
3. **Read-Only Boundary Guardrail:** Model strictly barred from mutating decisions; mandatory quote citations.
4. **Synchronized Text Transcript:** Live chat bubble displaying spoken words.

### Verification Gate:
- Unit tests verifying model cannot emit decision status mutations.
- Browser test matrix across Chrome, Safari, and Firefox.
- Hard timeout and token cap enforcement tests.
