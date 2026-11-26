"use client";

import React, { useState, useRef } from "react";
import { ReconciledFeedback, RequirementItem } from "@/lib/schemas/reconciliation";
import { useToast } from "@/lib/toastContext";
import { AttachmentItem } from "@/lib/media/types";
import { SourceEvidenceDrawer } from "./SourceEvidenceDrawer";
import { ExportDialog } from "./ExportDialog";

export type ResultTabId =
  | "reqs"
  | "con"
  | "ten"
  | "chg"
  | "dup"
  | "amb"
  | "brief";

export interface WorkspaceResultsProps {
  reconciliation: ReconciledFeedback;
  rawFeedback: string;
  projectContext?: string;
  attachments?: AttachmentItem[];
  analysisDuration?: number | null;
  meta?: {
    modelRequested?: string;
    modelUsed?: string;
    fallbackUsed?: boolean;
    durationMs?: number;
  } | null;
  initialTab?: ResultTabId;
  onOpenAgent?: () => void;
}

const COMPLEXITY_LABELS: Record<RequirementItem["complexity"], string> = {
  quick_fix: "quick fix",
  moderate: "moderate",
  major_rework: "major rework",
};

export const WorkspaceResults: React.FC<WorkspaceResultsProps> = ({
  reconciliation,
  rawFeedback,
  projectContext,
  attachments = [],
  analysisDuration,
  meta,
  initialTab,
  onOpenAgent,
}) => {
  const { showToast } = useToast();

  const requirements = reconciliation.requirements || [];
  const conflicts = reconciliation.conflicts || [];
  const tensions = reconciliation.tensions || [];
  const changes = reconciliation.changedInstructions || [];
  const duplicates = reconciliation.duplicates || [];
  const ambiguities = reconciliation.ambiguities || [];
  const clarifications = reconciliation.clarifications || [];

  const [activeTab, setActiveTab] = useState<ResultTabId>(
    initialTab || (conflicts.length > 0 ? "con" : "reqs")
  );
  const [priorityFilter, setPriorityFilter] = useState<"all" | "high" | "medium" | "low">("all");
  const [complexityFilter, setComplexityFilter] = useState<
    "all" | "quick_fix" | "moderate" | "major_rework"
  >("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "ready" | "blocked_by_conflict" | "requires_clarification" | "superseded"
  >("all");

  const [evidenceState, setEvidenceState] = useState<{
    isOpen: boolean;
    indices: number[];
    quote?: string;
    contextNote?: string;
  }>({
    isOpen: false,
    indices: [],
  });

  const [isExportOpen, setIsExportOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Parse actual chronological messages from rawFeedback matching backend 1-based line indexing
  const sourceMessages = React.useMemo(() => {
    const lines = rawFeedback
      .split(/\n+/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    return lines;
  }, [rawFeedback]);

  const categories = React.useMemo(
    () => ["all", ...Array.from(new Set(requirements.map((r) => r.category)))],
    [requirements]
  );

  const filteredRequirements = React.useMemo(() => {
    return requirements.filter((req) => {
      if (priorityFilter !== "all" && req.priority !== priorityFilter) return false;
      if (complexityFilter !== "all" && req.complexity !== complexityFilter) return false;
      if (categoryFilter !== "all" && req.category !== categoryFilter) return false;
      const reqStatus = req.status || "ready";
      if (statusFilter !== "all" && reqStatus !== statusFilter) return false;
      return true;
    });
  }, [requirements, priorityFilter, complexityFilter, categoryFilter, statusFilter]);

  const hasActiveFilters =
    priorityFilter !== "all" ||
    complexityFilter !== "all" ||
    categoryFilter !== "all" ||
    statusFilter !== "all";

  const tabs: { id: ResultTabId; label: string; count?: number }[] = [
    { id: "reqs", label: "Requirements", count: requirements.length },
    { id: "con", label: "Conflicts", count: conflicts.length },
    { id: "ten", label: "Tensions", count: tensions.length },
    { id: "chg", label: "Changes", count: changes.length },
    { id: "dup", label: "Duplicates", count: duplicates.length },
    { id: "amb", label: "Ambiguities", count: ambiguities.length },
    { id: "brief", label: "Brief" },
  ];

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let next = idx;
    if (e.key === "ArrowRight") next = (idx + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    else return;
    e.preventDefault();
    setActiveTab(tabs[next].id);
    tabRefs.current[next]?.focus();
  };

  const openEvidence = (indices: number[], quote?: string, contextNote?: string) => {
    setEvidenceState({
      isOpen: true,
      indices,
      quote,
      contextNote,
    });
  };

  const handleCopyQuestion = async (key: string, question: string) => {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard API unavailable");
      }
      await navigator.clipboard.writeText(question);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
      showToast({
        title: "Question copied",
        description: "Clarification question copied to clipboard.",
        variant: "success",
      });
    } catch {
      showToast({
        title: "Copy failed",
        description: "Could not access clipboard. Please copy manually.",
        variant: "error",
      });
    }
  };

  const totalMessages =
    reconciliation.summary.totalMessagesAnalyzed || sourceMessages.length;

  return (
    <div>
      {/* Operational metadata strip */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 12,
        }}
      >
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <span className="fx">
            {meta?.modelUsed
              ? `Live analysis · ${meta.modelUsed}${
                  meta.fallbackUsed ? ` (failover from ${meta.modelRequested})` : ""
                }`
              : "Live analysis"}
            {analysisDuration != null ? ` · ${analysisDuration}s` : ""}
          </span>
          <span className="fx">Tone: {reconciliation.summary.overallTone}</span>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {onOpenAgent && (
            <button type="button" className="btn s" onClick={onOpenAgent}>
              Ask Reconcile Agent
            </button>
          )}
          <button
            type="button"
            className="btn s"
            onClick={() => setIsExportOpen(true)}
          >
            Export brief
          </button>
        </div>
      </div>

      {/* Executive summary sentence */}
      <p style={{ marginBottom: 14, maxWidth: "70ch" }}>
        {reconciliation.summary.keyTakeaway}
      </p>

      {/* Summary Strip */}
      <div className="sm">
        <div>
          <b>{totalMessages}</b>
          messages
        </div>
        <div>
          <b>{requirements.length}</b>
          requirements
        </div>
        <div>
          <b className="t-con">{conflicts.length}</b>
          conflicts
        </div>
        <div>
          <b className="t-ten">{tensions.length}</b>
          tensions
        </div>
        <div>
          <b className="t-amb">{ambiguities.length}</b>
          ambiguities
        </div>
        {changes.length > 0 && (
          <div>
            <b className="t-sup">{changes.length}</b>
            superseded
          </div>
        )}
      </div>

      {/* Category Tabs */}
      <div className="tabs" role="tablist" aria-label="Reconciliation findings">
        {tabs.map((t, idx) => (
          <button
            key={t.id}
            ref={(el) => {
              tabRefs.current[idx] = el;
            }}
            id={`ws-tab-${t.id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === t.id}
            aria-controls={`ws-panel-${t.id}`}
            tabIndex={activeTab === t.id ? 0 : -1}
            onClick={() => setActiveTab(t.id)}
            onKeyDown={(e) => handleTabKeyDown(e, idx)}
          >
            {t.label}
            {t.count !== undefined && <sup>{t.count}</sup>}
          </button>
        ))}
      </div>

      {/* Requirements Tab */}
      {activeTab === "reqs" && (
        <div id="ws-panel-reqs" role="tabpanel" aria-labelledby="ws-tab-reqs">
          {requirements.length > 0 && (
            <div style={{ marginBottom: 14 }}>
              <div className="fl" role="group" aria-label="Filter by priority">
                {(["all", "high", "medium", "low"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    className="chip"
                    aria-pressed={priorityFilter === p}
                    onClick={() => setPriorityFilter(p)}
                  >
                    {p === "all" ? `All priorities (${requirements.length})` : p}
                  </button>
                ))}

                {(["all", "quick_fix", "moderate", "major_rework"] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    className="chip"
                    aria-pressed={complexityFilter === c}
                    onClick={() => setComplexityFilter(c)}
                  >
                    {c === "all" ? "All complexity" : COMPLEXITY_LABELS[c]}
                  </button>
                ))}

                {categories.length > 2 &&
                  categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className="chip"
                      aria-pressed={categoryFilter === cat}
                      onClick={() => setCategoryFilter(cat)}
                    >
                      {cat === "all" ? "All categories" : cat}
                    </button>
                  ))}

                {(["all", "ready", "blocked_by_conflict", "requires_clarification", "superseded"] as const).map(
                  (st) => {
                    const labelMap = {
                      all: "All readiness",
                      ready: "ready",
                      blocked_by_conflict: "blocked",
                      requires_clarification: "clarification",
                      superseded: "superseded",
                    };
                    return (
                      <button
                        key={st}
                        type="button"
                        className="chip"
                        aria-pressed={statusFilter === st}
                        onClick={() => setStatusFilter(st)}
                      >
                        {labelMap[st]}
                      </button>
                    );
                  }
                )}

                {hasActiveFilters && (
                  <button
                    type="button"
                    className="btn s"
                    onClick={() => {
                      setPriorityFilter("all");
                      setComplexityFilter("all");
                      setCategoryFilter("all");
                      setStatusFilter("all");
                    }}
                  >
                    Clear filters
                  </button>
                )}
              </div>
            </div>
          )}

          {filteredRequirements.length === 0 ? (
            <div className="empty">
              <h3>
                {hasActiveFilters
                  ? "No requirements match the selected filters"
                  : "No atomic requirements extracted"}
              </h3>
              <p style={{ margin: "8px auto 0" }}>
                {hasActiveFilters
                  ? "Clear active priority, complexity, or category filters to view all requirements."
                  : "No standalone requirements were identified in this batch."}
              </p>
            </div>
          ) : (
            filteredRequirements.map((req) => {
              const linkedDup = duplicates.find(
                (d) => d.canonicalRequirementId === req.id
              );
              const allEvidenceIndices = [
                ...req.evidence.map((e) => e.messageIndex),
                ...(linkedDup ? linkedDup.occurrences.map((o) => o.messageIndex) : []),
              ];

              const reqStatus = req.status || "ready";
              const statusTagClass =
                reqStatus === "blocked_by_conflict"
                  ? "t-con"
                  : reqStatus === "requires_clarification"
                  ? "t-amb"
                  : reqStatus === "superseded"
                  ? "t-sup"
                  : "t-ok";
              const statusLabel =
                reqStatus === "blocked_by_conflict"
                  ? "blocked by conflict"
                  : reqStatus === "requires_clarification"
                  ? "requires clarification"
                  : reqStatus === "superseded"
                  ? "superseded"
                  : "ready";

              return (
                <div key={req.id} className="card">
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                    <span className={`tag ${statusTagClass}`}>{statusLabel}</span>
                    <span className="mono mut">
                      {req.category} &middot; {req.priority} &middot;{" "}
                      {COMPLEXITY_LABELS[req.complexity]}
                    </span>
                  </div>
                  <h3>{req.title}</h3>
                  <p className="mut" style={{ marginBottom: 10 }}>
                    {req.description}
                  </p>
                  {reqStatus !== "ready" && req.statusReason && (
                    <div className="ask" style={{ marginBottom: 10 }}>
                      <span className="qs">{statusLabel}</span>
                      {req.statusReason}
                    </div>
                  )}

                  {linkedDup && linkedDup.occurrences.length > 1 && (
                    <p className="mono mut" style={{ marginBottom: 8 }}>
                      Consolidated duplicate mentions:{" "}
                      {linkedDup.occurrences.map((o) => `Msg ${o.messageIndex}`).join(" ↔ ")}
                    </p>
                  )}

                  {req.evidence.map((ev, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className="q"
                      onClick={() =>
                        openEvidence(allEvidenceIndices, ev.quote, ev.contextNote)
                      }
                    >
                      <span className="qs">Message {ev.messageIndex}</span>
                      &ldquo;{ev.quote}&rdquo;
                    </button>
                  ))}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Conflicts Tab */}
      {activeTab === "con" && (
        <div id="ws-panel-con" role="tabpanel" aria-labelledby="ws-tab-con">
          {conflicts.length === 0 ? (
            <div className="empty">
              <h3>No contradictions detected</h3>
              <p style={{ margin: "8px auto 0" }}>
                No opposing directives were flagged in this feedback batch.
              </p>
            </div>
          ) : (
            conflicts.map((c) => (
              <div key={c.id} className="card">
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  <span className="tag t-con">contradiction</span>
                  <span className="mono mut">
                    {c.conflictType.replace("_", " ")} &middot; unresolved (human decision required)
                  </span>
                </div>
                <h3>{c.topic}</h3>
                <div className="vs">
                  <button
                    type="button"
                    className="q"
                    onClick={() =>
                      openEvidence(
                        [c.earlierInstruction.messageIndex, c.laterInstruction.messageIndex],
                        c.earlierInstruction.quote,
                        `Earlier directive: ${c.earlierInstruction.statement}`
                      )
                    }
                  >
                    <span className="qs">
                      Earlier &middot; Message {c.earlierInstruction.messageIndex}
                    </span>
                    &ldquo;{c.earlierInstruction.quote}&rdquo;
                  </button>
                  <button
                    type="button"
                    className="q"
                    onClick={() =>
                      openEvidence(
                        [c.laterInstruction.messageIndex, c.earlierInstruction.messageIndex],
                        c.laterInstruction.quote,
                        `Later directive: ${c.laterInstruction.statement}`
                      )
                    }
                  >
                    <span className="qs">
                      Later &middot; Message {c.laterInstruction.messageIndex}
                    </span>
                    &ldquo;{c.laterInstruction.quote}&rdquo;
                  </button>
                </div>
                <div className="ask">
                  <span className="qs">Question for the client &middot; decision required</span>
                  {c.recommendedQuestion}
                </div>
                <button
                  type="button"
                  className="btn s"
                  style={{ marginTop: 10 }}
                  onClick={() => handleCopyQuestion(c.id, c.recommendedQuestion)}
                >
                  {copiedKey === c.id ? "Copied" : "Copy question"}
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tensions Tab */}
      {activeTab === "ten" && (
        <div id="ws-panel-ten" role="tabpanel" aria-labelledby="ws-tab-ten">
          {tensions.length === 0 ? (
            <div className="empty">
              <h3>No stylistic tensions detected</h3>
              <p style={{ margin: "8px auto 0" }}>
                Aesthetic preferences in this batch are aligned.
              </p>
            </div>
          ) : (
            tensions.map((t) => (
              <div key={t.id} className="card">
                <span className="tag t-ten">tension</span>
                <h3>{t.topic}</h3>
                <div className="vs">
                  {t.competingPreferences.map((pref, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className="q"
                      onClick={() =>
                        openEvidence(
                          t.competingPreferences.map((p) => p.messageIndex),
                          pref.quote,
                          pref.aspect
                        )
                      }
                    >
                      <span className="qs">
                        Message {pref.messageIndex} &middot; {pref.aspect}
                      </span>
                      &ldquo;{pref.quote}&rdquo;
                    </button>
                  ))}
                </div>
                <p className="mut">{t.editorialGuidance}</p>
                <div className="ask">
                  <span className="qs">Question for the client</span>
                  {t.clientQuestion}
                </div>
                <button
                  type="button"
                  className="btn s"
                  style={{ marginTop: 10 }}
                  onClick={() => handleCopyQuestion(t.id, t.clientQuestion)}
                >
                  {copiedKey === t.id ? "Copied" : "Copy question"}
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Changes / Superseded Tab */}
      {activeTab === "chg" && (
        <div id="ws-panel-chg" role="tabpanel" aria-labelledby="ws-tab-chg">
          {changes.length === 0 ? (
            <div className="empty">
              <h3>No superseded instructions</h3>
              <p style={{ margin: "8px auto 0" }}>
                No explicit temporal overrides were recorded in this batch.
              </p>
            </div>
          ) : (
            changes.map((c) => (
              <div key={c.id} className="card">
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  <span className="tag t-sup">superseded</span>
                  <span className="mono mut">{c.status.replace(/_/g, " ")}</span>
                </div>
                <h3>{c.topic}</h3>
                <div className="vs">
                  <button
                    type="button"
                    className="q"
                    onClick={() =>
                      openEvidence(
                        [c.earlier.messageIndex, c.later.messageIndex],
                        c.earlier.quote
                      )
                    }
                  >
                    <span className="qs">Earlier &middot; Message {c.earlier.messageIndex}</span>
                    &ldquo;{c.earlier.quote}&rdquo;
                  </button>
                  <button
                    type="button"
                    className="q"
                    onClick={() =>
                      openEvidence(
                        [c.later.messageIndex, c.earlier.messageIndex],
                        c.later.quote
                      )
                    }
                  >
                    <span className="qs">Later &middot; Message {c.later.messageIndex}</span>
                    &ldquo;{c.later.quote}&rdquo;
                  </button>
                </div>
                <p className="mut">{c.evolutionNote}</p>
              </div>
            ))
          )}
        </div>
      )}

      {/* Duplicates Tab */}
      {activeTab === "dup" && (
        <div id="ws-panel-dup" role="tabpanel" aria-labelledby="ws-tab-dup">
          {duplicates.length === 0 ? (
            <div className="empty">
              <h3>No semantic duplicates detected</h3>
              <p style={{ margin: "8px auto 0" }}>
                Each instruction in this batch appeared only once.
              </p>
            </div>
          ) : (
            duplicates.map((d) => (
              <div key={d.id} className="card">
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  <span className="tag">duplicate</span>
                  <span className="mono mut">maps to {d.canonicalRequirementId}</span>
                </div>
                <h3>{d.consolidatedStatement}</h3>
                {d.occurrences.map((occ, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="q"
                    onClick={() =>
                      openEvidence(
                        d.occurrences.map((o) => o.messageIndex),
                        occ.quote
                      )
                    }
                  >
                    <span className="qs">Message {occ.messageIndex}</span>
                    &ldquo;{occ.quote}&rdquo;
                  </button>
                ))}
              </div>
            ))
          )}
        </div>
      )}

      {/* Ambiguities Tab */}
      {activeTab === "amb" && (
        <div id="ws-panel-amb" role="tabpanel" aria-labelledby="ws-tab-amb">
          {ambiguities.length === 0 ? (
            <div className="empty">
              <h3>No subjective ambiguities detected</h3>
              <p style={{ margin: "8px auto 0" }}>
                No vague buzzwords requiring client calibration were found.
              </p>
            </div>
          ) : (
            ambiguities.map((a) => (
              <div key={a.id} className="card">
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  <span className="tag t-amb">ambiguity</span>
                  <span className="mono mut">{a.strategy}</span>
                </div>
                <h3>&ldquo;{a.vaguePhrase}&rdquo;</h3>
                <button
                  type="button"
                  className="q"
                  onClick={() =>
                    openEvidence([a.messageIndex], a.quote, a.riskExplanation)
                  }
                >
                  <span className="qs">Message {a.messageIndex}</span>
                  &ldquo;{a.quote}&rdquo;
                </button>
                <p className="mut" style={{ marginTop: 8 }}>
                  {a.riskExplanation}
                </p>
                {a.suggestedOptions && a.suggestedOptions.length > 0 && (
                  <div style={{ marginTop: 10 }}>
                    <span className="qs">Grounded interpretations</span>
                    <ul style={{ paddingLeft: 18, marginTop: 4 }}>
                      {a.suggestedOptions.map((opt, idx) => (
                        <li key={idx} style={{ fontSize: 15 }}>
                          {opt}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="ask">
                  <span className="qs">{a.strategy}</span>
                  {a.clarificationQuestion}
                </div>
                <button
                  type="button"
                  className="btn s"
                  style={{ marginTop: 10 }}
                  onClick={() => handleCopyQuestion(a.id, a.clarificationQuestion)}
                >
                  {copiedKey === a.id ? "Copied" : "Copy question"}
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Brief Tab */}
      {activeTab === "brief" && (
        <div id="ws-panel-brief" role="tabpanel" aria-labelledby="ws-tab-brief">
          {clarifications.length > 0 && (
            <div className="card">
              <span className="tag t-con">clarifications ({clarifications.length})</span>
              <h3>Grounded client questions</h3>
              {clarifications.map((clr) => (
                <div key={clr.id} className="ask">
                  <span className="qs">
                    {clr.topic} &middot; {clr.strategy}
                  </span>
                  {clr.question}
                </div>
              ))}
            </div>
          )}

          <pre>{reconciliation.clientRevisionBriefMarkdown}</pre>
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <button
              type="button"
              className="btn"
              onClick={() => setIsExportOpen(true)}
            >
              Export brief
            </button>
          </div>
        </div>
      )}

      <SourceEvidenceDrawer
        isOpen={evidenceState.isOpen}
        messages={sourceMessages}
        highlightedIndices={evidenceState.indices}
        selectedQuote={evidenceState.quote}
        contextNote={evidenceState.contextNote}
        attachments={attachments}
        onClose={() => setEvidenceState((prev) => ({ ...prev, isOpen: false }))}
      />

      <ExportDialog
        reconciliation={reconciliation}
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        projectContext={projectContext}
      />
    </div>
  );
};
