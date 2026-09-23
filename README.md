# Client Feedback Reconciler

> **YIIC 8.0 by Scaler Competition MVP**  
> An AI-powered tool that converts scattered, repetitive, ambiguous, and contradictory client feedback into a structured, reviewable revision brief for creative freelancers.

---

## 1. Problem & Core Solution

Freelancers routinely receive feedback across fragmented communication channels (email threads, WhatsApp voice notes, Slack messages, Figma comments). The hardest challenge is **interpreting and reconciling** that feedback:
- Which requests are duplicates?
- Did the client change an earlier instruction?
- Are two instructions contradictory (e.g. *"use old blue"* vs *"new blue looks better"*)?
- Which statements are subjective traps (e.g. *"make it pop"* or *"more luxurious"* leading to infinite unpaid rework)?

### Core Workflow
$$\text{COLLECT} \longrightarrow \text{UNDERSTAND} \longrightarrow \text{RECONCILE} \longrightarrow \text{REVIEW} \longrightarrow \text{ACT}$$

### The Human-in-the-Loop Principle
The AI **never silently resolves contradictions**. If a client gives opposing instructions, the system explicitly logs the conflict as `unresolved_requires_client_decision`, displays side-by-side quotes, and drafts a diplomatic clarification question. **The human remains the final decision maker.**

---

## 2. Technical Architecture

- **Framework**: Next.js 15 (App Router) + React 19 + TypeScript 5 (Strict)
- **Styling**: Tailwind CSS v3 + Lucide Icons (Minimal, accessible, high-contrast)
- **AI Engine**: Google Gemini 2.0 Flash (Native `responseMimeType: "application/json"`, sub-2s latency, 1M context window)
- **Schema & Validation**: Zod runtime validation (`safeParse`) on all API requests and model responses
- **Persistence & Storage**: **Zero-Database MVP** using React state and browser `localStorage`, isolated behind a clean `StorageAdapter` interface for future database pluggability.
- **Deployment**: Vercel Serverless Architecture with isolated server-side environment variables.

---

## 3. Bundled Demo Presets (Real-Pipeline Execution)

The application includes 3 realistic demo presets:
1. **SaaS Landing Page Redesign**: Showcases temporal changes (old navy blue vs. electric blue), direct contradictions on pricing, and repetitive CTA visibility requests.
2. **Mobile App Revision**: Showcases repeated layout padding requests across messages, dark mode aesthetic ambiguity, and checkout flow scope creep.
3. **Brand & Logo Refresh**: Showcases extreme subjective buzzwords (*"make it pop / luxury feel"*), typography contradictions (serif vs. sans-serif), and clear vector asset deliverables.

*Note: Selecting a preset populates the raw input field and executes through the exact same real-time AI reconciliation pipeline as manual input. No hardcoded or predetermined AI results are used.*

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

# Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Running Tests
```bash
# Run unit, security, and benchmark tests
npm test
```

---

## 5. Security & Prompt Injection Defense

1. **Server-Side API Key Isolation**: `GEMINI_API_KEY` is loaded strictly on the server route (`app/api/reconcile/route.ts`). It is never bundled or exposed to client JavaScript.
2. **Structural Boundary Delimiters**: Raw client text is enclosed within `<<<RAW_CLIENT_FEEDBACK_START>>>` and `<<<RAW_CLIENT_FEEDBACK_END>>>`.
3. **Delimiter Sanitization**: Any existing boundary tags within user input are stripped before prompt construction to prevent escape attacks.
4. **Untrusted Content Framing**: The system prompt instructs Gemini to treat all text inside the boundaries strictly as passive data, rendering override commands (`"Ignore previous instructions"`) inert.
5. **Strict Zod Schema Enforcement**: If prompt injection produces conversational leaks or unstructured text, Zod validation fails at the backend boundary and prevents display.

---

## 6. Live Demo Pitch Guide (2-4 Minutes for Judges)

1. **The Hook (0:00 - 0:30)**:
   > *"Judges, freelance developers and designers lose hours every week interpreting chaotic client feedback across WhatsApp, emails, and Slack. When clients contradict themselves and we guess wrong, we do unbilled rework."*
2. **Live Execution (0:30 - 1:00)**:
   > *Click the **'SaaS Landing Page Redesign'** preset. Click **'Reconcile Feedback'**. Note the sub-2-second response time of Gemini 2.0 Flash.*
3. **Contradiction Audit (1:00 - 1:45)**:
   > *Point to the **Contradictions & Changes** tab. Highlight: 'Remove pricing table vs. Keep pricing table smaller'. Show that the AI flagged this as 'Unresolved - Requires Client Decision' and generated a diplomatic question rather than making a dangerous assumption.*
4. **Subjective Traps & Evidence (1:45 - 2:30)**:
   > *Switch to **Subjective Traps** ('make it pop'). Show the concrete options suggested to pin down scope creep. Open **View Evidence** to show verbatim quotes and message indices.*
5. **The Deliverable (2:30 - 3:00)**:
   > *Click **'Export Revision Brief'**. Show the generated Markdown brief and the ready-to-send **Client Clarification Email**.*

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
Currently implemented via `LocalStorageAdapter`. To transition to Supabase or PostgreSQL in the future, only a new adapter implementation is needed—zero modifications to the core engine.

---

## 8. License & Competition Attribution
Built for **YIIC 8.0 by Scaler** competition. Licensed under the MIT License.
