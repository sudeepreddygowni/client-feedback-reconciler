# 05 — Backend & Data Architecture Specification
## Client Feedback Reconciler: Contracts, Schemas & Ephemeral Execution

> **Document Status:** Backend & Data Systems Specification  
> **Target Runtime:** Next.js 14 App Router, Vercel Serverless (Node.js runtime), Client-Side Storage  
> **Core Privacy Guarantee:** 100% Stateless Server. Zero database connections, zero persistent server storage.

---

## 1. Data Schema Design & Type Definitions

To support the Human Decision Ledger, precise character offsets, and multi-round evolution while preserving backward compatibility, the following Zod schemas and TypeScript types define the core data models.

### 1.1 Extended Evidence Reference Schema (`lib/schemas/reconciliation.ts`)

```typescript
import { z } from 'zod';

export const EvidenceRefSchema = z.object({
  sourceId: z.string().describe("Identifier for the message or file attachment"),
  quote: z.string().min(1).describe("Verbatim text extracted from client feedback"),
  startOffset: z.number().int().nonnegative().optional().describe("Start character index in raw text"),
  endOffset: z.number().int().nonnegative().optional().describe("End character index in raw text"),
  matchStatus: z.enum(["exact", "normalized", "needs_review"]).default("exact"),
  confidence: z.number().min(0).max(1).default(1.0),
});

export type EvidenceRef = z.infer<typeof EvidenceRefSchema>;
```

### 1.2 Human Decision Ledger Schema (`lib/storage/types.ts`)

```typescript
export const DecisionStatusSchema = z.enum([
  "unreviewed",
  "needs_clarification",
  "human_decided",
  "client_confirmed",
  "reopened",
  "dismissed_as_false_positive"
]);

export type DecisionStatus = z.infer<typeof DecisionStatusSchema>;

export const DecisionRecordSchema = z.object({
  findingId: z.string().describe("Stable ID of the contradiction or tension"),
  status: DecisionStatusSchema.default("unreviewed"),
  actor: z.literal("human").describe("Must be human. Model is strictly barred from setting this"),
  selectedOptionId: z.string().optional().describe("ID of chosen clarification option, if applicable"),
  customDirective: z.string().optional().describe("Custom resolution text written by freelancer"),
  rationale: z.string().optional().describe("Why the human made this decision"),
  clientConfirmationSource: z.string().optional().describe("Reference to client email or message confirming resolution"),
  revision: z.number().int().positive().default(1),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type DecisionRecord = z.infer<typeof DecisionRecordSchema>;
```

### 1.3 Versioned Local Storage Envelope (`lib/storage/types.ts`)

```typescript
export const LocalSessionEnvelopeSchema = z.object({
  schemaVersion: z.literal(1),
  sessionId: z.string().uuid(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  activeRunId: z.string(),
  runs: z.record(
    z.string(), // runId
    z.object({
      runId: z.string(),
      timestamp: z.string().datetime(),
      rawInput: z.string(),
      reconciliation: z.any(), // ReconciledFeedback
      decisions: z.record(z.string(), DecisionRecordSchema),
    })
  ),
});

export type LocalSessionEnvelope = z.infer<typeof LocalSessionEnvelopeSchema>;
```

---

## 2. API Route Specifications & Streaming Contracts

### 2.1 Reconciliation Endpoint: `POST /api/reconcile`
- **Request Headers:** `Content-Type: application/json`
- **Response Headers:**  
  `Content-Type: text/event-stream; charset=utf-8`  
  `Cache-Control: no-cache, no-transform`  
  `Connection: keep-alive`  
  `X-Accel-Buffering: no` (disables reverse-proxy buffering)

#### Request Payload Validation (`ReconcileRequestSchema`):
```typescript
export const ReconcileRequestSchema = z.object({
  rawFeedback: z.string().min(10).max(25000),
  attachments: z.array(AttachmentSchema).max(10).optional(),
  includeClarificationDraft: z.boolean().default(true),
  confidenceThreshold: z.number().min(0).max(1).default(0.7),
}).refine(
  (data) => {
    if (!data.attachments || data.attachments.length === 0) return true;
    const totalBytes = data.attachments.reduce((sum, f) => sum + f.size, 0);
    return totalBytes <= 25 * 1024 * 1024; // 25 MB aggregate enforcement
  },
  { message: "Total aggregate attachment size must not exceed 25 MB" }
);
```

#### SSE Event Flow Protocol:
1. **Heartbeat Event (Every 3,000ms):**
   ```
   : ping
   ```
2. **Progress Status Event:**
   ```
   event: progress
   data: {"stage": "parsing_atomic", "message": "Extracting atomic requirements...", "elapsedMs": 1200}
   ```
3. **Terminal Result Event (Success):**
   ```
   event: result
   data: { ... ReconciledFeedback JSON ... }
   ```
4. **Terminal Error Event (Failure):**
   ```
   event: error
   data: {"code": "MODEL_TIMEOUT", "message": "Analysis exceeded execution budget", "retryable": true}
   ```
5. **Stream Termination:** Server invokes `controller.close()`. Exactly **one** terminal event (`result` or `error`) is guaranteed.

---

### 2.2 Copilot Endpoint: `POST /api/copilot`
- **Purpose:** Answers user queries, explains tension subtleties, and drafts neutral client emails grounded strictly in the current reconciliation snapshot.
- **Safety Boundary:** The system instruction injects the frozen `ReconciledFeedback` payload as read-only context. The copilot is architecturally barred from altering reconciliation findings or decision states.

---

## 3. Serverless Dynamic Budget Scaling (`lib/gemini.ts`)

To avoid gateway timeouts across disparate deployment tiers, execution budgets are calculated dynamically at runtime:

```typescript
export interface BudgetConfiguration {
  deadlineMs: number;
  primaryTimeoutMs: number;
  fallbackTimeoutMs: number;
  isSeverelyConstrained: boolean;
}

export function getBudgetConfiguration(): BudgetConfiguration {
  const isVercelHobby = process.env.VERCEL_ENV && !process.env.VERCEL_PROJECT_ID; // or custom Hobby flag
  
  if (isVercelHobby) {
    // 10s hard execution limit on Vercel Hobby
    return {
      deadlineMs: 8500,
      primaryTimeoutMs: 5000,
      fallbackTimeoutMs: 3000,
      isSeverelyConstrained: true,
    };
  }
  
  // Standard Pro / Enterprise / Local development (30s limit)
  return {
    deadlineMs: 26500,
    primaryTimeoutMs: 16000,
    fallbackTimeoutMs: 9500,
    isSeverelyConstrained: false,
  };
}
```

---

## 4. Local Storage Adapter Architecture (`lib/storage/`)

To preserve client confidentiality, persistence is implemented entirely on the client:

```mermaid
flowchart LR
    UI["React Workbench UI"] <--> Adapter["LocalStorageAdapter<br/>(lib/storage/adapter.ts)"]
    Adapter <--> Validator["Zod Schema Validator<br/>(schemaVersion: 1)"]
    Validator <--> LS[("Browser LocalStorage<br/>(Encrypted / Origin-Scoped)")]
```

### Safety Guarantees:
1. **Additive Migrations:** The schema version (`schemaVersion: 1`) is verified before reading. If an older version is detected, an automated migration transformer runs.
2. **Pre-Save Backup:** Prior to writing state updates, the previous state is copied to a temporary backup key (`_cfr_backup_session`). If serialization or quota fails, the previous state is restored without data corruption.
3. **Quota Protection:** If `localStorage` exceeds browser quota (typically 5–10MB), unneeded cached rendered HTML is pruned, retaining only the structured JSON findings and decision ledger.
