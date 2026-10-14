# 04 — Product Workflow Blueprint & Decision Lifecycle
## Client Feedback Reconciler: End-to-End Operational Journey

> **Document Status:** Product Workflow Specification  
> **Target Persona:** Freelance Web Developers, Frontend Engineers, Digital Product Designers  
> **Governing Axiom:** *"The system doesn't decide what the client meant. It makes uncertainty visible so the freelancer can decide."*

---

## 1. The 8-Stage Operational Lifecycle

```mermaid
flowchart TD
    A["1. COLLECT<br/>(Paste Multi-Channel Notes & Attachments)"] --> B["2. UNDERSTAND<br/>(Extract Atomic Requirements & 8-Taxonomy)"]
    B --> C["3. RECONCILE<br/>(Contradictions, Tensions, Temporal & Dedup)"]
    C --> D["4. REVIEW<br/>(Inspect Evidence Quotes & Clarification Cards)"]
    D --> E["5. DECIDE<br/>(Human Decision Ledger & Rationale)"]
    E --> F["6. CLARIFY<br/>(Generate Neutral Questions & Gmail Link)"]
    E --> G["7. EXPORT<br/>(Markdown Brief, Print PDF & JSON Backup)"]
    G --> H["8. EVOLUTION<br/>(Round 2 Feedback Ingestion & Delta Diffing)"]
    H --> C
```

---

## 2. Stage-by-Stage Workflow Details

### Stage 1: COLLECT (Raw Feedback Ingestion)
- **User Actions:**  
  The freelancer copies unorganized, raw feedback from client communication channels (WhatsApp chats, Slack threads, email chains, client loom transcripts, and uploaded PDF/TXT briefs) into the Workbench Input Area.
- **System Safeguards:**  
  - Boundary Delimiter Sanitization: Raw text is wrapped within `<<<RAW_CLIENT_FEEDBACK_START>>>` to neutralize prompt injection attacks.
  - Size Limits: Input text validated between 10 and 25,000 characters.
  - Attachment Bounds: Up to 10 files with an aggregate size $\le 25$ MB.
  - Zero Storage Ingestion: Raw input is held in browser memory and sent ephemerally over HTTPS to `/api/reconcile`.

---

### Stage 2: UNDERSTAND (Atomic Extraction & Categorization)
- **Model Role (Generative):**  
  Parses raw conversational text into discrete, actionable feedback units (atomic requirements).
- **Deterministic Safeguards:**  
  - Each item is classified into one of 8 strict taxonomies: `Layout`, `Visual`, `Typography`, `Color`, `Copy`, `Functionality`, `Assets`, `General`.
  - Zod schema rejects invalid category names.

---

### Stage 3: RECONCILE (Relational Conflict & Pattern Analysis)
The core relational intelligence pipeline executes five concurrent analyses:
1. **Direct Contradictions:** Flags mutually exclusive polar opposites (e.g., *"Make header sticky"* vs *"Header must scroll with page"*).
2. **Temporal Supersession:** Identifies where a subsequent client message explicitly alters an earlier directive.
3. **Stylistic Tensions:** Separates subjective aesthetic balance (e.g., *"Make it modern but playful"*) from hard logical bugs.
4. **Semantic Deduplication:** Groups identical instructions repeated across multiple channels into a single consolidated item with frequency counts.
5. **Ambiguity & Buzzword Isolation:** Flags vague phrases (*"make it pop"*, *"clean vibes"*) and generates specific, concrete interpretation paths.

---

### Stage 4: REVIEW (Evidence Inspection & Uncertainty Mapping)
- **UI Surface:** Workbench split view. Left pane retains raw feedback; right pane displays structured findings grouped by severity (Direct Contradictions $\rightarrow$ Stylistic Tensions $\rightarrow$ Scope Creep $\rightarrow$ Deduplicated Items).
- **Evidence Verification:**  
  Every finding displays verbatim quotes from the client. Clicking a quote focuses and highlights the exact sentence in the raw input panel.
- **Needs Source Review Fallback:**  
  If an evidence quote cannot be matched to the raw input with $>90\%$ string similarity, a visual warning tag (`Needs Source Review`) appears, preventing unverified assumptions.

---

### Stage 5: DECIDE (The Human Decision Ledger)

```mermaid
stateDiagram-v2
    [*] --> unreviewed: Initial Reconciliation
    unreviewed --> needs_clarification: Freelancer flags ambiguity
    unreviewed --> human_decided: Freelancer chooses option / writes directive
    unreviewed --> dismissed_as_false_positive: Freelancer rejects non-issue
    
    needs_clarification --> client_confirmed: Client confirms via email
    needs_clarification --> human_decided: Freelancer proceeds on assumption
    
    human_decided --> reopened: New round of feedback contests decision
    client_confirmed --> reopened: Scope changed in later email
    
    reopened --> human_decided: New resolution adopted
    reopened --> needs_clarification: Further discussion required
```

#### Decision State Definitions:
1. `unreviewed` (Default): The system has surfaced a contradiction; no human assessment has been recorded.
2. `needs_clarification`: The freelancer determines that client input is required before implementation can begin.
3. `human_decided`: The freelancer has chosen one of the proposed options or authored a custom resolution directive.
4. `client_confirmed`: The client has explicitly validated the resolution in writing.
5. `reopened`: Subsequent client communication contradicts or reopens a previously resolved item.
6. `dismissed_as_false_positive`: The freelancer determines that the flagged tension is intentional or non-conflicting.

#### Architectural Constraints:
- **Zero AI Authority:** The AI model is strictly prohibited from populating `human_decided` or `client_confirmed`.
- **Audit Provenance:** Every transition records `actor: "human"`, an ISO timestamp, and an optional human rationale string.
- **Undo Stack:** Freelancers can undo or revert any decision state at any time.

---

### Stage 6: CLARIFY (Neutral Question Generation & Outreach)
- **Role:** Generates clear, non-defensive questions that present conflicting options without assigning blame.
- **Example Question:**  
  *"For the header navigation, we noted two different preferences: (A) keeping it permanently fixed at the top, or (B) letting it scroll with the page. Which approach would you prefer for this release?"*
- **Delivery Mechanisms:**  
  - One-click copy to clipboard.
  - Direct Gmail compose deep link (`https://mail.google.com/mail/?view=cm&fs=1&...`) populated with recipient, subject, and neutral body.
  - Zero automated sending: The freelancer retains complete control over email transmission.

---

### Stage 7: EXPORT (Structured Briefs & PDF Production)
- **Deliverables Generated:**
  1. **Markdown Revision Brief:** Complete structured report ready for insertion into Linear, GitHub Issues, Notion, or Trello.
  2. **Plain Text Summary:** Compact changelog for quick pasting into Slack or WhatsApp.
  3. **Print-Optimized Document:** Clean layout with UI controls hidden for printing or saving as a PDF client agreement.
  4. **State Backup (JSON):** Exportable schema file containing findings and human decisions for local project archiving.

---

### Stage 8: EVOLUTION (Multi-Round Reconciliation)
- When a client replies to clarification questions or sends a follow-up feedback round, the freelancer uploads the new text as **Round 2**.
- The Evolution Engine:
  - Preserves Round 1 decisions in an immutable historical snapshot.
  - Identifies which Round 1 questions have been answered.
  - Flags any new contradictions introduced by Round 2.
  - Surfaces a unified, cumulative project brief.
