# 09 — First Sprint Execution Plan (Sprint 1)
## Client Feedback Reconciler: Smallest Safe, High-Leverage Implementation Sprint

> **Document Status:** Actionable Sprint Specification  
> **Target Scope:** Baseline Formalization, Product Truth Alignment & Schema Hardening  
> **Precondition:** Explicit user approval before making any code modifications.

---

## 1. Sprint Objective & Bounded Scope

Sprint 1 delivers immediate, zero-risk value by eliminating all documented discrepancies between marketing copy and source code, formalizing verified reliability hardening, and enforcing the aggregate attachment byte limit.

### Bounded Tasks:
1. **Task 1.1:** Commit verified uncommitted reliability modifications (`app/api/reconcile/route.ts`, `app/api/copilot/route.ts`, `app/page.tsx`, `lib/gemini.ts`, `lib/copilot/stream.ts`, `__tests__/streaming-reconciliation.test.ts`).
2. **Task 1.2:** Update model disclosures in `app/faq/page.tsx` and `app/how-it-works/page.tsx` to truthfully describe the `flash-lite` dual-model pipeline.
3. **Task 1.3:** Clarify privacy and operational logging language in `app/why/page.tsx` and `app/limitations/page.tsx`.
4. **Task 1.4:** Enforce 25 MB aggregate attachment size limit in `lib/schemas/reconciliation.ts` via Zod `.refine()`.
5. **Task 1.5:** Author new automated unit tests validating aggregate attachment byte limits and copy integrity.
6. **Task 1.6:** Scaffold `lib/storage/types.ts` with foundational types for the upcoming Phase 1 Decision Ledger.

---

## 2. File-by-File Modification Specifications

### Task 1.2 & 1.3: Product Truth Copy Updates

#### File: `app/faq/page.tsx`
```tsx
// Replace references to Gemini 2.5 Flash / Pro with truthful runtime description:
- "We use Google's Gemini 2.5 Flash for rapid extraction and Gemini 2.5 Pro for complex reasoning failover."
+ "We use Google's ultra-low-latency Gemini Flash-Lite as the primary relational parser with deterministic fallback to Gemini 3.1 Flash-Lite to guarantee sub-30-second serverless execution budgets."
```

#### File: `app/why/page.tsx`
```tsx
// Clarify privacy and telemetry boundaries:
- "Zero telemetry collectors, no tracking, complete privacy."
+ "Zero third-party marketing trackers, zero client profiling, and zero persistent database storage. We record only ephemeral serverless operational diagnostics (request IDs, latencies, and token counters) to maintain platform reliability."
```

---

### Task 1.4: Aggregate Attachment Byte Validator

#### File: `lib/schemas/reconciliation.ts`
```typescript
export const ReconcileRequestSchema = z.object({
  rawFeedback: z.string().min(10).max(25000),
  attachments: z.array(AttachmentSchema).max(10).optional(),
  includeClarificationDraft: z.boolean().default(true),
  confidenceThreshold: z.number().min(0).max(1).default(0.7),
}).refine(
  (data) => {
    if (!data.attachments || data.attachments.length === 0) return true;
    const totalBytes = data.attachments.reduce((sum, file) => sum + (file.size || 0), 0);
    return totalBytes <= 25 * 1024 * 1024;
  },
  {
    message: "Total aggregate attachment size must not exceed 25 MB",
    path: ["attachments"],
  }
);
```

---

### Task 1.5: Unit Test Specification

#### File: `__tests__/attachment-aggregate-limit.test.ts`
```typescript
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { ReconcileRequestSchema } from '../lib/schemas/reconciliation';

describe('Attachment Aggregate Size Enforcement', () => {
  test('accepts attachments within 25 MB aggregate limit', () => {
    const payload = {
      rawFeedback: "Valid feedback with attachments under aggregate ceiling",
      attachments: [
        { name: "file1.txt", type: "text/plain", size: 10 * 1024 * 1024, content: "base64..." },
        { name: "file2.txt", type: "text/plain", size: 12 * 1024 * 1024, content: "base64..." },
      ],
    };
    const result = ReconcileRequestSchema.safeParse(payload);
    assert.strictEqual(result.success, true);
  });

  test('rejects attachments exceeding 25 MB aggregate limit', () => {
    const payload = {
      rawFeedback: "Valid feedback with attachments exceeding aggregate ceiling",
      attachments: [
        { name: "file1.txt", type: "text/plain", size: 10 * 1024 * 1024, content: "base64..." },
        { name: "file2.txt", type: "text/plain", size: 10 * 1024 * 1024, content: "base64..." },
        { name: "file3.txt", type: "text/plain", size: 6 * 1024 * 1024, content: "base64..." }, // 26 MB total
      ],
    };
    const result = ReconcileRequestSchema.safeParse(payload);
    assert.strictEqual(result.success, false);
    if (!result.success) {
      assert.match(result.error.errors[0].message, /must not exceed 25 MB/);
    }
  });
});
```

---

### Task 1.6: Decision Ledger Type Foundation

#### File: `lib/storage/types.ts`
Create complete TypeScript interfaces and Zod schemas for `DecisionStatus`, `DecisionRecord`, and `LocalSessionEnvelope` as specified in Document 05.

---

## 3. Sprint Verification & Acceptance Criteria

To complete Sprint 1, the following gates must be cleared:

1. **Test Gate:** Execute `npm test`. All 269 existing tests plus newly authored aggregate attachment tests must pass (expected: 271+ tests passing, 0 failures).
2. **Build Gate:** Execute `npm run build`. Next.js production build must compile with 0 errors across all 10 routes.
3. **Copy Audit:** Grep codebase for "Gemini 2.5" to confirm 0 outdated model references remain in user-facing routes.
4. **Git Checkpoint:** Clean, atomic commit created with descriptive commit message:
   ```bash
   git commit -m "fix(reliability): formalize sse heartbeats, truth copy & 25mb aggregate attachment check"
   ```
