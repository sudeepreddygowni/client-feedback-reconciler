# Client Feedback Reconciler

> **YIIC 8.0 by Scaler Competition MVP**  
> An AI-powered tool that converts scattered, repetitive, ambiguous, and contradictory client feedback into a structured, reviewable revision brief for creative freelancers.

---

## 1. Problem & Core Solution

Freelancers routinely receive feedback across fragmented communication channels (email threads, WhatsApp messages, Slack snippets, client notes). The central challenge is **interpreting and reconciling** that feedback:
- Which requests are duplicates?
- Did the client change an earlier instruction?
- Are two instructions contradictory (e.g. *"use old blue"* vs *"new blue looks better"*)?
- Which statements are subjective traps (e.g. *"make it pop"* or *"more luxurious"* that risk unpaid scope creep)?

### Core Workflow
$$\text{COLLECT} \longrightarrow \text{UNDERSTAND} \longrightarrow \text{RECONCILE} \longrightarrow \text{REVIEW} \longrightarrow \text{ACT}$$

### Human-in-the-Loop Architecture
The application is architected so contradictory instructions are not silently resolved by the AI:
1. **Prompt Guardrail**: The system prompt instructs the model to preserve opposing instructions and formulate diplomatic clarification questions.
2. **Schema Enforcement**: The Zod schema enforces `resolutionStatus: z.literal("unresolved_requires_client_decision")`. If the model attempts to mark a contradiction as resolved, server-side validation rejects the payload.
3. **Review Workspace**: The UI presents earlier and subsequent instructions side-by-side with verbatim quotes, leaving the final decision to the human freelancer.

---

## 2. Technical Architecture

- **Framework**: Next.js 15 (App Router) + React 19 + TypeScript 5 (Strict)
- **Styling**: Tailwind CSS v3 + Lucide Icons (Minimal, accessible, high-contrast)
- **AI Integration**: Google Gemini Flash API via server-side REST interface with header-based authentication, low-temperature (0.1) inference, and JSON mode.
- **Resilient Multi-Model Failover**: If a model endpoint experiences temporary capacity spikes (HTTP 503) or rate limits (HTTP 429), the server sequentially attempts verified fallback models (`gemini-3.6-flash`, `gemini-3.1-flash-lite`, `gemini-3.1-flash-lite-preview`, `gemini-flash-lite-latest`). If all attempts fail, the client receives a structured error message rather than a crash.
- **Rate Limiting Protection**: In-memory sliding-window IP rate limiter (`lib/rateLimit.ts`) protects Gemini API quotas against runaway client bursts without external infrastructure dependencies.
- **Schema & Validation**: Zod runtime validation (`safeParse`) on both incoming client requests and outgoing LLM responses.
- **Persistence & Storage**: **Zero-Database MVP** using React state and browser `localStorage`, decoupled behind a `StorageAdapter` interface for future database upgrades.
- **Deployment**: Vercel Serverless Architecture with environment variables isolated server-side.

---

## 3. Bundled Demo Presets (Real-Pipeline Execution)

The application includes 3 realistic demo presets:
1. **SaaS Landing Page Redesign**: Demonstrates temporal changes (old navy blue vs. electric blue), direct contradictions on pricing, and repetitive CTA visibility requests.
2. **Mobile App Revision**: Demonstrates repeated layout padding requests across messages, dark mode aesthetic ambiguity, and checkout flow scope changes.
3. **Brand & Logo Refresh**: Demonstrates subjective buzzwords (*"make it pop / luxury feel"*), typography contradictions (serif vs. sans-serif), and vector asset deliverables.

*Note: Selecting a preset populates the input field and executes through the exact same live AI reconciliation pipeline as manual input. No hardcoded or predetermined results are used.*

---

## 4. Getting Started Locally

### Prerequisites
- Node.js 18+ (tested on Node v20/v26)
- A Google Gemini API Key ([Google AI Studio](https://aistudio.google.com/))

### Installation
```bash
# Clone the repository
git clone <repo-url>
cd client-feedback-reconciler

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env.local
# Add your GEMINI_API_KEY to .env.local:
# GEMINI_API_KEY="AIzaSy..."
# GEMINI_MODEL="gemini-3.6-flash"

# Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Running Tests
```bash
# Run unit and benchmark schema tests
npm test

# Run live end-to-end integration suite against local server
npx tsx __tests__/verify-live-pipeline.ts
```

---

## 5. Security & Prompt Injection Defense


1. **Server-Side API Key Isolation**: `GEMINI_API_KEY` is loaded strictly on the server route (`app/api/reconcile/route.ts`). It is never bundled into client JavaScript.
2. **Structural Boundary Delimiters**: Raw client text is enclosed within `<<<RAW_CLIENT_FEEDBACK_START>>>` and `<<<RAW_CLIENT_FEEDBACK_END>>>`.
3. **Delimiter Sanitization**: Any delimiter strings inside user input are stripped before prompt construction to mitigate boundary escape attempts.
4. **Untrusted Content Framing**: The system prompt instructs Gemini to treat all text inside the boundaries strictly as passive feedback, mitigating prompt override commands (`"Ignore previous instructions"`).
5. **Strict Zod Schema Enforcement**: If injected content causes conversational leaks or unstructured text, Zod validation fails at the backend boundary and prevents malformed data from reaching the UI.

*Note: Delimiter containment and schema validation provide defense-in-depth, but like all prompt-based defenses, they represent risk mitigation rather than a mathematical guarantee against all possible prompt manipulations.*

---

## 6. Testing & Quality Assurance

### Automated Testing
- **Unit & Schema Tests** (`__tests__/schemas.test.ts`): Verifies that valid reconciliation objects pass, undersized feedback is rejected, and autonomous conflict resolution is syntactically blocked.
- **Boundary Defense Tests** (`__tests__/prompt-injection.test.ts`): Verifies delimiter wrapping and sanitization.
- **Synthetic Benchmark Suite** (`__tests__/benchmark.test.ts`): 15 synthetic test scenarios evaluating specific edge cases (temporal changes, stylistic tensions, false positives).
- **Live Pipeline Verification Suite** (`__tests__/verify-live-pipeline.ts`): Integration test script verifying end-to-end responses against the running Next.js server and live Gemini API across 13 test categories.

### Real-World Validation Note
Synthetic benchmarks demonstrate expected behavior on designed test cases. They do **not** replace validation with real freelancers. The next phase of development focuses on gathering feedback from active freelance developers and designers on real, anonymized client threads.

---

## 7. Storage Abstraction Architecture

Persistence is decoupled from UI and API logic via the `StorageAdapter` interface (`lib/storage/types.ts`):
```typescript
export interface StorageAdapter {
  saveSession(session: StoredReconciliationSession): Promise<void>;
  getSession(id: string): Promise<StoredReconciliationSession | null>;
  listSessions(): Promise<StoredReconciliationSession[]>;
  deleteSession(id: string): Promise<void>;
  saveDraft(rawFeedback: string, projectContext?: string): Promise<void>;
  getDraft(): Promise<{ rawFeedback: string; projectContext?: string } | null>;
  clearDraft(): Promise<void>;
}
```
Currently implemented via `LocalStorageAdapter`. To transition to Supabase or PostgreSQL in the future, only a new adapter implementation is needed—the core reconciliation engine remains unchanged.

---

## 8. Current Limitations

1. **Text-Only Ingestion**: The MVP processes raw text and transcribed messages; direct image OCR or Figma canvas integration is not included.
2. **Single-Round Session Scope**: Reconciles the provided feedback batch in one pass; multi-turn threaded chat back to the client is intentionally not supported to preserve the Human-in-the-Loop decision point.
3. **Segmentation Heuristics**: Message indexing relies on newline and numbering conventions in the pasted text; unstructured run-on paragraphs may be grouped into fewer message indices.

---

## 9. License & Competition Attribution
Built for **YIIC 8.0 by Scaler** competition. Licensed under the MIT License.
