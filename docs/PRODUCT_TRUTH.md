# Product Truth: Client Feedback Reconciler

> **YIIC 8.0 by Scaler Competition Reference**  
> Status: Defensible Baseline Definition (Phase 2 Audit)  
> Core Philosophy: **PRODUCT TRUTH > MARKETING LANGUAGE > ASSUMPTIONS**

---

## 1. One-Line Product Definition

**Client Feedback Reconciler** is an AI-assisted workspace that parses fragmented, repetitive, ambiguous, and contradictory client feedback into a structured, citation-backed revision brief for human review and confirmation.

---

## 2. Problem

Creative freelancers (web developers, UI/UX designers, brand designers) lose unbillable hours not simply because clients send extensive feedback, but because client feedback arrives as unorganized, contradictory, and shifting thoughts spread across disparate channels (emails, WhatsApp notes, Slack snippets). 

When two client messages contradict each other or a directive is subjectively vague, **the cost of guessing wrong is costly rework and strained client relationships.**

Standard LLMs exacerbate this problem by silently guessing intent, inventing compromises, or quietly picking one instruction over another without alerting the user.

---

## 3. Intended User

- **Primary Persona:** Freelance web developers, frontend engineers, UI/UX designers, and digital creatives.
- **Context:** Working on client projects with asynchronous feedback loops where client stakeholders communicate informally without maintaining structured changelogs.
- **Workflow Fit:** Used after collecting a round of feedback and *before* beginning billable implementation revisions.

---

## 4. Core Workflow

$$\text{COLLECT} \longrightarrow \text{UNDERSTAND} \longrightarrow \text{RECONCILE} \longrightarrow \text{REVIEW} \longrightarrow \text{ACT}$$

1. **COLLECT:** Freelancer pastes raw, unformatted feedback messages or notes into the workspace.
2. **UNDERSTAND:** The model parses discrete atomic instructions and classifies their categories.
3. **RECONCILE:** The relational pipeline identifies duplicates, flags direct contradictions, captures temporal changes, and isolates stylistic tensions.
4. **REVIEW:** The freelancer inspects conflicting directives side-by-side with verbatim evidence quotes and clarification options.
5. **ACT:** The freelancer exports a Markdown revision brief or clarification questions to confirm intent with the client before writing code or altering designs.

---

## 5. Current Capabilities

| Capability | Implementation Mechanism | Category | Validation Level | Known Limitations |
|---|---|---|---|---|
| **Atomic Requirement Extraction** | `lib/prompt.ts`, `lib/schemas/reconciliation.ts`, `lib/reconciliation/postProcessing.ts` | Hybrid | Level 2 (Unit) + Level 3 (Live) | Message boundary splitting relies on punctuation and line-breaks; complex run-on sentences may merge. |
| **Categorization (8 taxonomies)** | `lib/schemas/reconciliation.ts` regex preprocessors | Hybrid | Level 2 (Unit) | Fixed taxonomy (Layout, Visual, Typography, Color, Copy, Functionality, Assets, General). |
| **Semantic Deduplication** | `lib/prompt.ts`, `lib/reconciliation/postProcessing.ts` | Hybrid | Level 2 (Adversarial) | Identifies repeated actionable intent across $\ge 2$ messages; subtle nuanced differences may occasionally group. |
| **Direct Contradiction Detection** | `lib/prompt.ts`, `lib/schemas/reconciliation.ts` | Hybrid | Level 2 (Adversarial) + Level 3 (Live) | Flags mutually exclusive statements (A vs Not A); requires semantic polarity in text. |
| **Temporal Supersession Tracking** | `lib/prompt.ts`, `lib/schemas/reconciliation.ts`, `postProcessing.ts` | Hybrid | Level 2 (Adversarial) | Assumes chronological order of pasted input (Msg 1 earlier than Msg 2). |
| **Stylistic Tension Isolation** | `lib/prompt.ts`, `lib/reconciliation/postProcessing.ts` | Hybrid | Level 2 (Adversarial) + Level 3 (Live) | Separates aesthetic balance from hard conflicts; strictly removes ungrounded layout/grid jargon. |
| **Ambiguity Detection & Strategy** | `lib/prompt.ts`, `lib/reconciliation/postProcessing.ts` | Hybrid | Level 2 (Adversarial) | Distinguishes genuine buzzwords ("make it pop") from standard relative adjustments ("make larger"). |
| **Verbatim Evidence Tracing** | `lib/schemas/reconciliation.ts` (`EvidenceRefSchema`) | Hybrid | Level 2 (Unit) | Verbatim quotation fidelity depends on model output, validated against source text. |
| **Human-in-the-Loop Guarantees** | `lib/schemas/reconciliation.ts`, `postProcessing.ts` | Deterministic | Level 2 (Unit) | System architecturally forbids autonomous conflict resolution (`clientDecisionRequired: true`). |
| **Delimiter Prompt Injection Defense** | `lib/prompt.ts` (`<<<RAW_CLIENT_FEEDBACK_START>>>`) | Deterministic + Prompt | Level 2 (Adversarial) | Sanitizes boundary tokens; treats enclosed text as passive untrusted input. |
| **Schema Validation & Post-Processing** | `lib/schemas/reconciliation.ts`, `lib/reconciliation/postProcessing.ts` | Deterministic | Level 2 (Unit) | Strictly rejects non-conforming model payloads at API boundary. |
| **Multi-Model Failover & Timeout** | `lib/gemini.ts`, `app/api/reconcile/route.ts` | Deterministic | Level 2 (Unit) + Level 3 (Live) | Enforces 26.5s budget, handles 503/429/504 with sequential model failovers. |
| **In-Memory Rate Limiting** | `lib/rateLimit.ts`, `app/api/reconcile/route.ts` | Deterministic | Level 2 (Unit) | Sliding-window per IP (15 req/min); scoped to single serverless instance. |

---

## 6. Explicit Non-Capabilities

To maintain intellectual honesty with YIIC judges, the product **does NOT**:
1. **Autonomous Client Communication:** The tool does not send automated emails, WhatsApp messages, or Slack alerts to clients.
2. **Autonomous Conflict Resolution:** The tool never decides which client instruction "wins". It flags conflicts for human decision.
3. **Automated Asset/Code Modification:** It does not edit Figma files, alter CSS, or modify source code repositories.
4. **Project Management Replacement:** It is not a task tracker, ticketing system, or Gantt chart (Jira/Linear alternative).
5. **Contractual / Scope Arbitration:** It flags potential scope creep, but does not provide legal contract interpretations.
6. **100% LLM Accuracy Guarantee:** It acknowledges that generative AI output is probabilistic, which is why deterministic Zod schemas and post-processing constrain every output.

---

## 7. AI vs. Deterministic Responsibilities

| Responsibility | Handled By | Failure Mode Protection |
|---|---|---|
| Natural language interpretation | Gemini LLM (Generative) | Constrained by temperature (0.1) and system instruction. |
| Semantic clustering & extraction | Gemini LLM (Generative) | Atomic instruction coverage restored in post-processing if dropped. |
| Initial clarification drafting | Gemini LLM (Generative) | Neutralized in post-processing; ungrounded jargon stripped. |
| Input length & syntax validation | Zod `ReconcileRequestSchema` | Rejects payloads $< 10$ or $> 25,000$ characters with HTTP 400. |
| Output structural conformity | Zod `ReconciledFeedbackSchema` | Rejects malformed JSON with HTTP 502. |
| Decision-lock enforcement | Zod Literal + Coercion | Locks `resolutionStatus: "unresolved_requires_client_decision"` and `clientDecisionRequired: true`. |
| Deduplication validity | TypeScript Post-Processing | Enforces occurrence count $\ge 2$ and strips cross-conflict collisions. |
| Grounding / Jargon sanitization | TypeScript Post-Processing | Strips invented terms (grids, padding, vertical stacking) from brief. |
| Request budget & timeouts | `AbortController` + Budget Clock | Kills attempts exceeding budget; prevents serverless timeouts. |
| Quota protection | Sliding-window Rate Limiter | Blocks bursts $> 15$ req/min per IP with HTTP 429. |

---

## 8. Human-in-the-Loop Guarantee

The central architectural thesis of this project is:
> **"The system doesn't decide what the client meant. It makes uncertainty visible so the freelancer can decide."**

We guarantee this via three architectural layers:
1. **Schema Layer:** `resolutionStatus` is typed as `z.literal("unresolved_requires_client_decision")`. A payload attempting to mark a conflict as "resolved" or "winner_chosen" fails schema validation.
2. **Post-Processing Layer:** Every clarification item has `clientDecisionRequired` coerced to `true`. Changed instructions are surfaced as temporal conflicts.
3. **UI Review Layer:** The review interface presents earlier vs. later instructions side-by-side with verbatim quotation proof, giving the freelancer copy-ready clarification questions.

---

## 9. Evidence Hierarchy

- **LEVEL 1 — Implementation Evidence:** Functional TypeScript/Next.js codebase in repository.
- **LEVEL 2 — Automated Test Evidence:** 40/40 passing unit/schema tests in `__tests__/` verifying deterministic guarantees, schema coercion, and adversarial edge cases.
- **LEVEL 3 — Live Synthetic Evidence:** End-to-end execution against live Google Gemini API verifying that `TEST 003` (Pricing contradiction) and `TEST 007` (Atomic requirements across tensions) pass live.
- **LEVEL 4 — Adversarial Synthetic Evidence:** 16 synthetic stress scenarios probing prompt injection, false positive conflicts, and relational sequences.
- **LEVEL 5 — Real User Evidence:** **NOT YET ESTABLISHED.** No monitored trials with external freelancers have been conducted.
- **LEVEL 6 — Measured Outcome Evidence:** **NOT YET ESTABLISHED.** No empirical metrics on time saved or rework reduction have been collected.

---

## 10. Current Test Evidence

- **Unit & Schema Suite (`npm test`):** 40 tests passing (139ms execution time).
- **Type Safety (`npx tsc --noEmit`):** Clean compilation, 0 TypeScript errors.
- **Production Build (`npm run build`):** Clean Next.js 15 App Router build in 973ms.
- **Live Pipeline Verification (`__tests__/run-live-regression.ts`):**
  - `TEST 003` (Remove vs Keep Pricing): PASS (13.7s) via model failover.
  - `TEST 007` (Atomic Requirements Across Tensions): PASS (18.0s) via model failover.
  - `TEST 005, 008, 012, 015`: Exercised upstream Gemini free-tier capacity limits (HTTP 503 high demand spike and HTTP 429 20-RPM limit), demonstrating that the failover and error reporting pipeline functions under upstream degradation.

---

## 11. Synthetic vs. Real-World Validation

```
REAL USER VALIDATION: NOT YET ESTABLISHED
MEASURED TIME SAVINGS: NOT YET ESTABLISHED
```

- All three demo presets (`SaaS Landing Page Redesign`, `Mobile App Revision`, `Brand & Logo Refresh`) are **synthetic demonstration fixtures** designed to exhibit specific failure modes in client feedback.
- They must **never** be presented to judges as "customer case studies" or "field trials."
- They demonstrate **pipeline capabilities under controlled test inputs**, not historical customer data.

---

## 12. Known Limitations

1. **Text-Only Ingestion:** Processes text transcripts and pasted notes; does not support audio transcription, video walkthroughs, or direct Figma comment API scraping.
2. **Pasted Message Indexing:** Message boundaries rely on line breaks and numbering in pasted text. Unpunctuated stream-of-consciousness text may be grouped into fewer message indices.
3. **Upstream Free-Tier Rate Limits:** The Google Gemini free tier limits `gemini-3.6-flash` to 20 requests per minute and exhibits temporary 503 demand spikes during peak traffic.
4. **Single-Node Rate Limiting:** The in-memory sliding-window rate limiter is local to the active server instance; distributed multi-region serverless deployments require an external edge store.

---

## 13. Judge-Safe Claims

When presenting at YIIC 8.0, use these exact defensible statements:
- *"The system flags conflicting instructions side-by-side with verbatim quotes instead of silently choosing between them."*
- *"We combine probabilistic LLM extraction with deterministic Zod schema validation and post-processing invariants."*
- *"We tested the system against 16 synthetic adversarial scenarios designed around real freelancer pain points."*
- *"The tool never talks to the client directly; it empowers the freelancer with a clear, decision-ready revision brief."*
- *"Our human-in-the-loop guarantee is enforced in code: conflicts cannot be marked resolved by the AI."*
- *"We have verified the pipeline on live Gemini models and synthetic benchmarks; real-user validation and time-savings studies are the next milestone."*

---

## 14. Claims We Must NOT Make

- $\times$ *"Our AI achieves 100% accuracy in client feedback interpretation."*
- $\times$ *"Saves freelancers 10 hours on every project."* (Unmeasured)
- $\times$ *"Production-proven by hundreds of active agencies."* (Untrue)
- $\times$ *"Autonomous client reconciliation engine."* (Misleading — it is human-in-the-loop)
- $\times$ *"Replaces project management tools like Linear or Jira."* (Out of scope)
- $\times$ *"Eliminates all client miscommunication."* (Impossible claim)

---

## 15. Validation Still Required

Before commercial deployment, the following empirical validation is required:
1. **User Testing:** Qualitative observation of 5–10 freelancers processing real, anonymized client feedback threads.
2. **Quote Accuracy Benchmark:** Measuring verbatim match accuracy between client messages and extracted quotes across diverse formatting styles.
3. **Time-to-Brief Study:** Comparing the time required to manually audit a 20-message feedback thread vs. reviewing the reconciled brief.
4. **Edge Infrastructure:** Upgrading from local in-memory rate limiting to distributed edge rate limiting (Upstash KV / Cloudflare WAF) and acquiring a dedicated tier Gemini API key.
