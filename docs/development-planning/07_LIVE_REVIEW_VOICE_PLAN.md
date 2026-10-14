# 07 — Live Review Voice Feasibility & Controlled POC Plan
## Client Feedback Reconciler: Voice Copilot Architecture & Risk Governance

> **Document Status:** Exploratory Feasibility Study & Controlled POC Architecture  
> **Source Documents Audited:** Manus Live Review Voice Feasibility, Tech Architecture  
> **Engineering Verdict:** **Full-Duplex Conversational Voice is REJECTED.** Turn-Based Push-to-Talk Read-Only POC is GATED for Phase 4 under strict guardrails.

---

## 1. Critical Evaluation: Why Full-Duplex Voice is Rejected

The Manus documentation package explores two voice paradigms. We provide a definitive architectural verdict rejecting full-duplex conversational voice based on five severe risks:

```
+-----------------------------------------------------------------------------------------+
|                                    RISK SCORECARD                                       |
+-----------------------------------------------------------------------------------------+
| Risk Vector                 | Full-Duplex WebRTC Voice      | Turn-Based Read-Only POC  |
+-----------------------------+-------------------------------+---------------------------+
| 1. API Cost & Token Drain   | EXTREME ($0.06–$0.20/min)     | MINIMAL (<$0.005/query)   |
| 2. Infrastructure Footprint | REQUIRES STATEFUL SIGNALING   | NATIVE (Standard HTTPS)   |
| 3. Accidental State Mutation| HIGH DANGER (Voice triggers)  | IMPOSSIBLE (Read-only)    |
| 4. Hallucination / Drift    | HIGH (Free-form audio)        | NEAR ZERO (Bounded JSON)  |
| 5. Client NDA / Audio Privacy| CRITICAL (Microphone stream) | LOCAL (Explicit PTT hold) |
+-----------------------------------------------------------------------------------------+
```

### Risk 1.1: Cost & Infrastructure Footprint
Full-duplex real-time audio streams (via Gemini Multimodal Live API over WebSockets/WebRTC) require stateful signaling coordination, TURN/STUN relays, persistent audio frame buffering, and high-frequency token consumption. While technically feasible with dedicated relay infrastructure, managing stateful signaling coordination adds substantial operational overhead, cost, and complexity beyond our current lightweight, stateless REST/SSE deployment.

### Risk 1.2: Accidental Mutation of Human Decisions
In a conversational voice loop, background speech, ambient room noise, or misheard words could trigger unintended status changes in the Decision Ledger. In a tool where **human agency and client legal clarity are paramount**, automated voice mutations are completely unacceptable.

### Risk 1.3: Audio Privacy & Client Confidentiality
Freelancers frequently review confidential client briefs under strict Non-Disclosure Agreements (NDAs). Transmitting continuous, open-mic ambient room audio to cloud servers creates unacceptable client confidentiality risks.

---

## 2. The Approved Alternative: Turn-Based Push-to-Talk Read-Only POC

If and when voice capabilities are pursued (Phase 4), implementation will adhere strictly to a **Turn-Based, Push-to-Talk, Read-Only Voice Query** model:

```mermaid
sequenceDiagram
    autonumber
    actor User as Freelancer
    participant UI as Workbench Voice Pill
    participant API as /api/voice/query (Serverless)
    participant Model as Gemini Flash-Lite
    
    User->>UI: Press & Hold "Ask Copilot" Button
    UI->>UI: Capture Audio (MediaRecorder / Web Speech)
    User->>UI: Release Button (Explicit Query End)
    UI->>API: Transcribed Text Query + Frozen Reconciled JSON
    Note over API,Model: Read-Only Context Boundary Enforcement
    API->>Model: Query grounded strictly in JSON snapshot
    Model-->>API: Synthesized Response + Source Citations
    API-->>UI: Text Answer + Citations
    UI->>UI: Display Synchronized Text Transcript
    UI->>User: Play Spoken Answer (Browser Speech / Audio)
```

---

## 3. Strict Non-Negotiable Guardrails for Voice POC

Any voice implementation must comply with the following architectural invariants:

1. **Zero Mutation Authority:**  
   The voice endpoint is granted **read-only access** to the reconciliation data. The model prompt explicitly forbids generating status changes, modifying decisions, or marking contradictions as resolved.
2. **Mandatory Verbatim Citations:**  
   The model cannot speak an assertion without citing the corresponding `findingId` and quote. If asked a question not covered by the client feedback, the model is instructed to state: *"That topic was not mentioned in the client feedback."*
3. **Synchronized Text Transcript:**  
   Every spoken utterance must be rendered visually in a chat transcript panel simultaneously. Audio is never played in isolation.
4. **Session Duration & Budget Caps:**  
   - Maximum query duration: 15 seconds.
   - Maximum session queries: 5 queries per reconciliation run.
   - Hard execution timeout: 6 seconds per query.
5. **Typed Input Fallback:**  
   A standard text input box must accompany the voice button at all times for quiet environments or accessibility needs.

---

## 4. Phase 4 Technical Prerequisites & Gating

Before a single line of voice code is written, the following gating conditions must be met:
- [ ] Phase 0 (Truth Baseline), Phase 1 (Decision Ledger), and Phase 2 (Export & Evolution) are fully deployed and verified.
- [ ] User/Stakeholder explicitly approves the budget allocation and voice feature activation.
- [ ] Browser compatibility matrix verified across Chrome, Safari, and Firefox for `MediaRecorder` and `SpeechSynthesis`.
- [ ] Token-issuance security endpoint `/api/voice/session` designed with cryptographic short-lived tokens to prevent key exposure.
