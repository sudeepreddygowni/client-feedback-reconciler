# 06 — Frontend UX & Component Implementation Specification
## Client Feedback Reconciler: Visual Hierarchy, Design System & Interactive State

> **Document Status:** Frontend Engineering & UX Specification  
> **Visual Paradigm:** Warm Ivory & Midnight Navy Editorial System  
> **Typography System:** Syne, Instrument Serif Italic, Bricolage Grotesque, Inter, JetBrains Mono  
> **Accessibility Standard:** WCAG 2.1 AA Compliant (Contrast $\ge 4.5:1$, Keyboard Nav, Reduced Motion)

---

## 1. Component Hierarchy & Workbench Layout

The primary user interface operates as an asynchronous, dual-pane productivity workbench:

```
[NavigationBar: Logo | Live Model Indicator | Theme Switcher | Export Button]
----------------------------------------------------------------------------------
[Workbench Container]
  ├── Left Column: Ingestion & Source Context (45% width on desktop)
  │     ├── ChannelTabs: [All Channels | WhatsApp | Slack | Email | Meeting Notes]
  │     ├── RawFeedbackEditor: [Textarea with line numbers & highlight overlays]
  │     ├── AttachmentDropzone: [PDF/Image/TXT chips with individual & aggregate byte gauges]
  │     └── ActionControls: [Clear | Load Example | Reconcile Feedback Button]
  │
  └── Right Column: Intelligence & Decision Ledger (55% width on desktop)
        ├── AnalysisStatusBar: [Extraction metrics, confidence score, filter pills]
        ├── ContradictionDeck: [Direct Contradiction cards with side-by-side evidence]
        │     └── DecisionCard: [Status Badge | Option Radios | Custom Input | Rationale | History]
        ├── StylisticTensionDeck: [Aesthetic balance cards with nuanced trade-offs]
        ├── ScopeCreepDeck: [Out-of-scope directives flagged with contractual alerts]
        └── DeduplicatedDeck: [Consolidated instructions with source frequency badges]
```

---

## 2. Interactive Decision Ledger Component Spec (`components/workbench/DecisionCard.tsx`)

Every surfaced contradiction and stylistic tension renders an interactive **Decision Card** embodying the Human Authority Layer:

```tsx
interface DecisionCardProps {
  findingId: string;
  category: FeedbackCategory;
  statementA: { text: string; source: string; quote: string };
  statementB: { text: string; source: string; quote: string };
  options: Array<{ id: string; label: string; impact: string }>;
  decisionState: DecisionRecord;
  onUpdateDecision: (updated: DecisionRecord) => void;
  onUndo: (findingId: string) => void;
}
```

### Visual States & Color Tokens:
| Status | Light Mode Token | Dark Mode Token | Badge Label |
|---|---|---|---|
| `unreviewed` | `bg-stone-100 text-stone-700` | `bg-slate-800 text-slate-300` | ⚪ UNREVIEWED |
| `needs_clarification` | `bg-amber-100 text-amber-800 border-amber-300` | `bg-amber-950/40 text-amber-300 border-amber-700/50` | 🟡 NEEDS CLARIFICATION |
| `human_decided` | `bg-blue-100 text-blue-800 border-blue-300` | `bg-blue-950/40 text-blue-300 border-blue-700/50` | 🔵 DECIDED (HUMAN) |
| `client_confirmed` | `bg-emerald-100 text-emerald-800 border-emerald-300` | `bg-emerald-950/40 text-emerald-300 border-emerald-700/50` | 🟢 CLIENT CONFIRMED |
| `reopened` | `bg-red-100 text-red-800 border-red-300` | `bg-red-950/40 text-red-300 border-red-700/50` | 🔴 REOPENED |
| `dismissed_as_false_positive` | `bg-gray-100 text-gray-600 line-through` | `bg-slate-900 text-slate-500 line-through` | ✖ DISMISSED |

### Interactive Behaviors:
1. **Option Selection:** Clicking Option A or Option B immediately transitions status to `human_decided`, records `actor: "human"`, increments revision count, and logs the change to `localStorage`.
2. **Custom Override:** Freelancers can click *"Author Custom Resolution"*, opening an inline text editor to specify a bespoke instruction not suggested by the model.
3. **Rationale Drawer:** An expandable textarea allows recording *why* a particular decision was made (e.g., *"Confirmed verbally on client call Oct 14"*).
4. **Instant Undo:** An undo link in the card footer reverts to the immediately prior state in the revision stack.

---

## 3. Evidence Inspector & Bidirectional Highlighting

To ground every finding in undeniable client quotes:

```
+--------------------------------------------------------------------------+
|  EVIDENCE INSPECTOR                                                      |
|  Source: Client Email (Oct 12)                                           |
|  Quote: "Please make sure the hero image is completely black and white"   |
|  [Status: Exact Match 100%] [Jump to source in editor]                   |
+--------------------------------------------------------------------------+
```

### Highlighting Mechanics:
- When a user hovers or clicks an evidence chip in the right pane, the `RawFeedbackEditor` on the left smoothly scrolls to the exact character offset and applies an active glow highlight (`bg-blue-500/20 ring-1 ring-blue-500`).
- If an extracted quote cannot be matched in the raw source text due to normalization drift, the badge shifts to `Needs Source Review` (`bg-orange-500/20 text-orange-400`), signaling the freelancer to manually inspect the raw brief.

---

## 4. Clarification Outreach Modal (`components/results/ClarificationModal.tsx`)

When items are flagged as `needs_clarification`, the user can launch the Outreach Modal to generate non-confrontational client messages:

- **Tone Guardrail:** The copy drafter avoids defensive phrasing (e.g., *"You contradicted yourself"*). Instead, it adopts collaborative framing: *"To ensure the design matches your exact vision, we noticed two great options for the header navigation..."*
- **One-Click Actions:**
  - `Copy to Clipboard`: Copies formatted markdown or plain text with an animated checkmark confirmation.
  - `Compose in Gmail`: Opens a new browser tab with pre-filled Gmail parameters (`mailto:` fallback provided for local email clients).

---

## 5. Print & PDF Stylesheet (`@media print`)

To support client sign-off meetings and PDF attachments:

```css
@media print {
  /* Hide non-printable interface chrome */
  nav, footer, .theme-toggle, .action-buttons, .input-column, .toast-container {
    display: none !important;
  }
  
  /* Reset background canvas to clean white */
  body, .results-column {
    background: #ffffff !important;
    color: #000000 !important;
  }
  
  /* Render clean borders and page break controls */
  .decision-card {
    border: 1px solid #d1d5db !important;
    page-break-inside: avoid;
    margin-bottom: 1.5rem;
  }
  
  /* Ensure status badges print legibly in monochrome */
  .status-badge {
    border: 1px solid #000000 !important;
    color: #000000 !important;
    background: transparent !important;
  }
}
```

---

## 6. Accessibility & Viewport Resilience Matrix

- **Keyboard Focus:** All interactive cards, radio pills, and buttons feature visible focus outlines (`focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2`).
- **Screen Reader Announcer:** Live updates and streaming progress announcements utilize an `aria-live="polite"` container.
- **Viewport Support:**
  - `320px–480px` (Small Mobile): Single-column stacked layout with sticky tab navigation switching between Input and Results.
  - `768px–1024px` (Tablet): Responsive fluid grid with collapsible source panel.
  - `1280px+` (Desktop): Asymmetric 45/55 split-screen editorial workbench.
