# 10 — Strategic Decisions Required from User / Stakeholder
## Client Feedback Reconciler: Governance, Scope & Architectural Trade-Offs

> **Document Status:** Stakeholder Decision Register  
> **Purpose:** Document explicit strategic choices requiring user sign-off before proceeding with development beyond Sprint 1.

---

## Decision 1: Storage Architecture — Pure Local Browser vs. Cloud Persistence

### Context:
The Manus PRD suggests evaluating database backends (e.g., Supabase, PostgreSQL) for multi-device sync, while the current architecture is 100% ephemeral and stateless on the server.

### Options:
- **Option A (Recommended — Pure Local Storage):**  
  Implement the Decision Ledger entirely in browser `localStorage` / `IndexedDB` with schema versioning and JSON export/import.  
  - *Pros:* Zero cloud infrastructure costs, zero database maintenance, removes central database breach risks (though freelancers remain responsible for local device security and client NDA requirements).  
  - *Cons:* Decisions do not automatically sync across multiple devices (e.g., desktop to phone).
- **Option B (Hybrid / Optional Cloud Sync):**  
  Add optional account creation and server-side database sync.  
  - *Pros:* Seamless cross-device access.  
  - *Cons:* Massive increase in architectural complexity, GDPR/privacy compliance overhead, persistent storage liability for confidential client briefs.

### Recommendation:
**Adopt Option A.** Freelancers perform deep revision work on a primary workstation (laptop/desktop). Offline-first local storage aligns perfectly with the privacy-first brand promise.

---

## Decision 2: Live Review Voice Copilot — Strategic Direction

### Context:
The Manus documentation explores voice copilot review. Our technical evaluation definitively rejected full-duplex conversational WebRTC voice due to cost, latency, serverless incompatibility, and accidental state mutation risks.

### Options:
- **Option A (Recommended — Gate for Phase 4 as Turn-Based Read-Only POC):**  
  Do not build voice now. Focus exclusively on core reliability, truth alignment, and the Decision Ledger (Phases 0–3). Revisit a push-to-talk read-only POC only after core workflows are battle-tested.
- **Option B (Reject Voice Entirely):**  
  Remove voice from all roadmaps and product documentation. Position the tool strictly as a focused, text-and-document visual workbench.
- **Option C (Immediate Voice POC):**  
  Prioritize voice in Phase 1 alongside the Decision Ledger.

### Recommendation:
**Adopt Option A.** Building voice prematurely before the Decision Ledger exists risks wasting resources on a novelty feature rather than the core value proposition.

---

## Decision 3: Public Model Disclosure Terminology

### Context:
Public copy in `/faq` and `/how-it-works` currently mentions older "Gemini 2.5 Flash / Pro" models, whereas runtime code uses `gemini-flash-lite-latest` and `gemini-3.1-flash-lite`.

### Options:
- **Option A (Recommended — Descriptive Architecture + Footnote Transparency):**  
  Describe the engine publicly as *"Google Gemini Fast-Inference Engine with Low-Latency Failover"*, with an expandable technical detail footnote listing the exact runtime model identifiers (`gemini-flash-lite-latest` with fallback to `gemini-3.1-flash-lite`).  
  - *Pros:* Professional, avoids marketing buzzwords, yet fully defensible under technical evaluation.
- **Option B (Raw Model Identifiers):**  
  Directly expose the exact API string in main headline copy.  
  - *Pros:* 100% literal accuracy.  
  - *Cons:* Looks like developer debug code to non-technical creative users.

### Recommendation:
**Adopt Option A.**

---

## Decision 4: Operational Telemetry Disclosure Language

### Context:
Marketing pages claim "Zero telemetry collectors / no tracking", but the backend logs request IDs, execution latencies, and token counts to serverless stdout for reliability monitoring.

### Options:
- **Option A (Recommended — Honest Distinction):**  
  Adopt explicit, transparent wording:  
  > *"Zero advertising trackers, zero third-party analytics, and zero client content profiling. To maintain high serverless availability, our edge servers record only ephemeral operational diagnostic logs (request IDs, execution latencies, and token counters) which are automatically expunged after 72 hours."*
- **Option B (Strip All Server Logs):**  
  Remove all `console.log` statements from serverless routes to match the literal "zero telemetry" claim.  
  - *Cons:* Completely blinds engineering to runtime errors, quota exhaustion, and serverless timeouts.

### Recommendation:
**Adopt Option A.** True transparency earns trust with technical evaluators and enterprise users.

---

## Decision 5: Feedback Evolution Scope for Multi-Round Feedback

### Context:
Phase 3 introduces multi-round feedback (comparing Round 1 client feedback against a Round 2 response received days later).

### Options:
- **Option A (Recommended — Session-Diffing Ledger):**  
  Store Round 1 decisions as an immutable baseline. In Round 2, the AI classifies which Round 1 items were answered, which were refined, and highlights brand-new contradictions, leaving final confirmation to the user.
- **Option B (Full Chronological Timeline Parsing):**  
  Attempt to infer complex multi-party timeline graphs from unstructured message dates.  
  - *Cons:* High failure rate on informal chat exports lacking standard ISO timestamps.

### Recommendation:
**Adopt Option A.**
