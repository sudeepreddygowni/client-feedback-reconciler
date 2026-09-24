import React, { useState } from "react";
import { Check, Filter, Quote, Tag, Layers } from "lucide-react";
import { RequirementItem, DuplicateItem } from "@/lib/schemas/reconciliation";

interface RequirementListProps {
  requirements: RequirementItem[];
  duplicates?: DuplicateItem[];
  onOpenEvidence: (req: RequirementItem) => void;
}

export const RequirementList: React.FC<RequirementListProps> = ({
  requirements,
  duplicates = [],
  onOpenEvidence,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const categories = ["all", ...Array.from(new Set(requirements.map((r) => r.category)))];

  const filtered =
    selectedCategory === "all"
      ? requirements
      : requirements.filter((r) => r.category === selectedCategory);

  const getPriorityStyle = (priority: RequirementItem["priority"]) => {
    switch (priority) {
      case "high":
        return "bg-rose-500/10 text-rose-300 border-rose-500/20";
      case "medium":
        return "bg-amber-500/10 text-amber-300 border-amber-500/20";
      case "low":
        return "bg-zinc-800/80 text-zinc-400 border-white/[0.06]";
    }
  };

  const getComplexityBadge = (complexity: RequirementItem["complexity"]) => {
    switch (complexity) {
      case "quick_fix":
        return { label: "Quick Fix", style: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" };
      case "moderate":
        return { label: "Moderate", style: "text-sky-300 bg-sky-500/10 border-sky-500/20" };
      case "major_rework":
        return { label: "Major Rework", style: "text-purple-300 bg-purple-500/10 border-purple-500/20" };
    }
  };

  return (
    <div className="space-y-4">
      {/* Category Filter Pills */}
      {categories.length > 2 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          <Filter className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 rounded-md text-xs transition cursor-pointer font-medium whitespace-nowrap ${
                selectedCategory === cat
                  ? "bg-zinc-200 text-zinc-950 shadow-sm"
                  : "bg-[#141619] text-zinc-400 hover:text-zinc-200 border border-white/[0.05] hover:border-white/[0.12]"
              }`}
            >
              {cat === "all" ? `All Tasks (${requirements.length})` : cat}
            </button>
          ))}
        </div>
      )}

      {/* Actionable Requirement Cards */}
      <div className="space-y-2.5">
        {filtered.map((req) => {
          const compBadge = getComplexityBadge(req.complexity);
          return (
            <div
              key={req.id}
              className="bg-[#111315] border border-white/[0.07] hover:border-white/[0.14] rounded-xl p-4 sm:p-5 transition shadow-sm space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded bg-zinc-800 border border-white/[0.1] flex items-center justify-center text-zinc-300 shrink-0 mt-0.5">
                    <Check className="w-3 h-3" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-medium text-zinc-100 tracking-tight leading-snug">
                      {req.title}
                    </h4>
                    <p className="text-xs text-zinc-400 leading-relaxed font-normal">
                      {req.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 self-start shrink-0 font-mono text-[10px]">
                  <span className={`px-2 py-0.5 rounded border uppercase tracking-wider font-medium ${getPriorityStyle(req.priority)}`}>
                    {req.priority}
                  </span>
                  <span className={`px-2 py-0.5 rounded border tracking-tight font-medium ${compBadge.style}`}>
                    {compBadge.label}
                  </span>
                </div>
              </div>

              {/* Linked Duplicate Badge if task consolidates repeated messages */}
              {(() => {
                const linkedDup = duplicates.find((d) => d.canonicalRequirementId === req.id);
                if (!linkedDup || linkedDup.occurrences.length <= 1) return null;
                const occText = linkedDup.occurrences.map((o) => `Msg #${o.messageIndex}`).join(" ↔ ");
                return (
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-850/80 border border-white/[0.08] text-xs text-zinc-300">
                    <Layers className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span className="font-mono text-[11px] text-zinc-400">Repeated Request:</span>
                    <span className="font-mono text-[11px] text-emerald-400 font-medium">{occText}</span>
                    <span className="text-[11px] text-zinc-500 hidden sm:inline">({linkedDup.consolidatedStatement})</span>
                  </div>
                );
              })()}

              {/* Card Footer: Category & Evidence Trigger */}
              <div className="flex items-center justify-between pt-2.5 border-t border-white/[0.04] text-xs">
                <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 font-mono">
                  <Tag className="w-3 h-3 text-zinc-600" />
                  <span>{req.category}</span>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenEvidence(req)}
                  className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 transition cursor-pointer font-medium"
                >
                  <Quote className="w-3 h-3 text-zinc-500" />
                  <span>View Evidence ({req.evidence.length})</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
