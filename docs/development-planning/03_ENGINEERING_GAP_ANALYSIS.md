# 03 — Engineering Gap Analysis & Product Truth Audit
## Client Feedback Reconciler: Reconciling Documentation vs Codebase Reality

> **Document Status:** Architectural Gap Analysis  
> **Audited Baseline:** Commit `53c9a53` + Uncommitted Reliability Layer  
> **Source Documents Audited:** Manus PRD, UX Spec, Tech Architecture, QA Plan, Implementation Handoff

---

## 1. Product Truth vs. Public Copy Discrepancies (P0 Priority)

A rigorous audit comparing the actual TypeScript source code against the public marketing routes (`/faq`, `/how-it-works`, `/limitations`, `/why`) revealed three major truth discrepancies. In accordance with the core philosophy **"PRODUCT TRUTH > MARKETING LANGUAGE"**, these must be corrected prior to any feature expansion.

### Gap 1.1: AI Model Designation Mismatch
- **Marketing Claim (`app/faq/page.tsx` & `app/how-it-works/page.tsx`):**  
  Public copy claims the reconciliation engine runs on *"Gemini 2.5 Flash as the primary parser with Gemini 2.5 Pro as deep-reasoning failover."*
- **Source Code Truth (`lib/gemini.ts` lines 42–49):**  
  ```typescript
  export const GEMINI_CONFIG = {
    primaryModel: 'gemini-flash-lite-latest',
    fallbackModel: 'gemini-3.1-flash-lite',
    timeoutMs: 26500,
    temperature: 0.1,
  };
  ```
- **Analysis & Risk:**  
  The application utilizes the ultra-low-latency `flash-lite` family to satisfy serverless edge timeout budgets (10s on Vercel Hobby, 28s on Pro). Citing older or non-existent 2.5 Pro configurations damages credibility with technical evaluators and judges.
- **Required Remediation:**  
  Update all occurrences in `/faq`, `/how-it-works`, and metadata to accurately describe the dual-model low-latency pipeline: primary execution on `gemini-flash-lite-latest` with deterministic fallback to `gemini-3.1-flash-lite`.

---

### Gap 1.2: Attachment Byte Limit Enforcement Incomplete
- **Marketing Claim (`app/limitations/page.tsx` & `app/how-it-works/page.tsx`):**  
  Copy explicitly promises: *"Up to 10 files with an aggregate maximum of 25 MB."*
- **Source Code Truth (`lib/schemas/reconciliation.ts` lines 88–104):**  
  ```typescript
  export const ReconcileRequestSchema = z.object({
    rawFeedback: z.string().min(10).max(25000),
    attachments: z.array(AttachmentSchema).max(10).optional(),
    // ...
  });
  ```
  `AttachmentSchema` enforces `size <= 10 * 1024 * 1024` per file. However, **there is no aggregate byte summation validator**.
- **Analysis & Risk:**  
  A user attaching four 8MB files (32MB total) passes individual file checks and array count checks, but violates the advertised 25MB aggregate limit, risking serverless payload rejection (`413 Payload Too Large`) upstream in Vercel edge routers.
- **Required Remediation:**  
  Add a Zod `.refine()` validator to `ReconcileRequestSchema`:
  ```typescript
  .refine(
    (data) => {
      if (!data.attachments || data.attachments.length === 0) return true;
      const totalBytes = data.attachments.reduce((acc, file) => acc + file.size, 0);
      return totalBytes <= 25 * 1024 * 1024;
    },
    { message: "Total aggregate attachment size must not exceed 25 MB" }
  )
  ```

---

### Gap 1.3: Privacy & Operational Telemetry Disclosure
- **Marketing Claim (`app/why/page.tsx` & `app/limitations/page.tsx`):**  
  Copy asserts: *"Zero telemetry collectors, no tracking, complete privacy."*
- **Source Code Truth (`app/api/reconcile/route.ts` & `lib/rateLimit.ts`):**  
  The backend logs operational request diagnostic metadata to serverless stdout:
  ```typescript
  console.log(`[RECONCILE] reqId=${requestId} ip=${clientIp} duration=${ms} tokens=${tokenCount}`);
  ```
- **Analysis & Risk:**  
  While the application genuinely has **zero third-party marketing trackers, Google Analytics, or persistent client profiling**, the server does record ephemeral operational telemetry (latencies, token counts, anonymized IP rate limits) required for service health. Over-claiming "absolute zero telemetry" is technically inaccurate.
- **Required Remediation:**  
  Clarify copy in `/why` and `/limitations`:
  > *"Zero third-party trackers, zero persistent user profiling, and zero client data retention. The system logs only ephemeral operational metrics (request IDs, execution latencies, and token counters) to ensure serverless reliability."*

---

## 2. Core Functional Gaps (Manus PRD vs Codebase)

### Gap 2.1: Human Decision Ledger & Persistence
- **Current Codebase:**  
  Users can view conflicts, expand accordion cards, and select suggested options. However, this state is maintained solely in transient React component memory (`useState`). Reloading the page or closing the tab destroys all user decisions.
- **Manus PRD Target:**  
  A durable, offline-first Human Decision Ledger supporting:
  - 6 distinct states: `unreviewed`, `needs_clarification`, `human_decided`, `client_confirmed`, `reopened`, `dismissed_as_false_positive`.
  - Immutable audit attribution: `actor: "human"` (the AI is architecturally barred from authoring this).
  - Persistence in browser `localStorage` with versioned schema and undo history.
- **Effort & Impact:** High impact, moderate effort (Phase 1).

---

### Gap 2.2: Evidence Offset Fidelity & Document Highlighting
- **Current Codebase:**  
  `EvidenceRefSchema` extracts verbatim quotes (`text: string`) and an integer `messageIndex`. However, it does not calculate absolute start and end character offsets (`startOffset`, `endOffset`) relative to the raw input string.
- **Manus PRD Target:**  
  Precise bidirectional highlighting: clicking an evidence quote in the results pane highlights the exact corresponding text span in the input workbench, and vice versa.
- **Analysis & Solution:**  
  Relying on the LLM to output accurate character offsets produces hallucinations because token boundaries do not align with character indices. Instead, a **deterministic TypeScript post-processor** should calculate exact offsets using substring search with normalized whitespace tolerance.

---

### Gap 2.3: Feedback Evolution & Multi-Round Reconciliation
- **Current Codebase:**  
  Each reconciliation is a single-shot transaction. Pasting Round 2 feedback replaces Round 1 completely.
- **Manus PRD Target:**  
  A comparative session model where a user can upload a second round of client feedback (e.g., received via email three days later) and the system maps:
  - Which Round 1 tensions were resolved.
  - Which Round 1 instructions were refined or modified.
  - What new contradictions or scope creep emerged in Round 2.
- **Effort & Impact:** High complexity, high value (Phase 3).

---

### Gap 2.4: Clarification & Export Polish
- **Current Codebase:**  
  Basic copyable Markdown and a `mailto:` / Gmail link generator exist in `components/results/ExportModal.tsx`.
- **Manus PRD Target:**  
  - Neutral, non-accusatory clarification question templates.
  - Print-optimized CSS stylesheet (`@media print`) stripping UI chrome for clean client PDFs.
  - Structured JSON export and import for local backup and migration.

---

## 3. Reliability & Edge-Case Gaps

| Area | Current Codebase State | Manus Target / Ideal Architecture | Priority |
|---|---|---|:---:|
| **Serverless Keep-Alive** | Implemented locally via uncommitted SSE heartbeat (`: ping\n\n` every 3s). | Formally commit and document heartbeat protocol. | **P0** |
| **Stream Reader Cleanup** | Implemented locally via uncommitted `releaseLock()` in `app/page.tsx`. | Formally commit and document WebKit lock lifecycle. | **P0** |
| **Rate Limiting** | In-memory sliding window Map (`lib/rateLimit.ts`). | Sufficient for single-instance; Manus suggests Redis. In-memory retained to avoid infrastructure bloat. | **P2** |
| **Model Jargon Stripping** | Implemented in `lib/reconciliation/postProcessing.ts`. | Retain existing 12 regex filters removing flexbox/grid jargon. | **P1** |
| **Error Envelopes** | Standard HTTP 400/429/500 JSON. | Strict SSE terminal typed error events (`type: "error"`) without duplicate chunks. | **P1** |

---

## 4. Voice Copilot Critical Evaluation

The Manus package outlines two voice architectures:
1. **Full-Duplex Conversational Voice (WebRTC):** Rejected as an architectural anti-pattern for this product (see Document 07 for comprehensive risk analysis).
2. **Turn-Based Push-to-Talk Read-Only Voice:** Defensible as a controlled, exploratory proof of concept (Phase 4), provided that:
   - The model has **zero mutation rights** over the Decision Ledger.
   - Every statement requires source citation.
   - Text transcript fallback is rendered simultaneously.
   - Session duration and token counts are strictly bounded.
