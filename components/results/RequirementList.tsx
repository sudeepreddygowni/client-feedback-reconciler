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
        return "bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/40 font-bold";
      case "medium":
        return "bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200 border-amber-200 dark:border-amber-700/40 font-semibold";
      case "low":
        return "bg-[#F7F6F2] dark:bg-white/5 text-[#64748B] dark:text-[#A7A49C] border-[#E5E3DC] dark:border-white/[0.08]";
    }
  };

  const getComplexityBadge = (complexity: RequirementItem["complexity"]) => {
    switch (complexity) {
      case "quick_fix":
        return { label: "Quick Fix", style: "text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/40" };
      case "moderate":
        return { label: "Moderate", style: "text-[#101C3B] dark:text-[#F2F0EA] bg-[#F7F6F2] dark:bg-white/5 border-[#E5E3DC] dark:border-white/[0.08]" };
      case "major_rework":
        return { label: "Major Rework", style: "text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-700/40" };
    }
  };

  return (
    <div className="space-y-4">
      {/* Category Filter Pills */}
      {categories.length > 2 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs" role="toolbar" aria-label="Filter tasks by category">
          <Filter className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A7A49C] shrink-0" aria-hidden="true" />
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              aria-pressed={selectedCategory === cat}
              className={`px-3 py-1.5 rounded-lg text-xs transition cursor-pointer font-semibold whitespace-nowrap focus-ring ${
                selectedCategory === cat
                  ? "bg-[#101C3B] dark:bg-[#3B62FF] text-white shadow-sm"
                  : "bg-white dark:bg-white/5 text-[#64748B] dark:text-[#A7A49C] hover:text-[#101C3B] dark:hover:text-white border border-[#E5E3DC] dark:border-white/[0.08] hover:border-[#CBD5E1]"
              }`}
            >
              {cat === "all" ? `All Tasks (${requirements.length})` : cat}
            </button>
          ))}
        </div>
      )}

      {/* Actionable Requirement Rows */}
      <div className="space-y-2.5">
        {filtered.map((req) => {
          const compBadge = getComplexityBadge(req.complexity);
          return (
            <div
              key={req.id}
              className="bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] hover:border-[#CBD5E1] dark:hover:border-white/20 rounded-2xl p-4 sm:p-5 transition shadow-sm space-y-3 print-break-inside-avoid text-[#101C3B] dark:text-[#F2F0EA]"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5">
                    <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-semibold text-[#101C3B] dark:text-white tracking-tight leading-snug">
                      {req.title}
                    </h4>
                    <p className="text-xs text-[#64748B] dark:text-[#A7A49C] leading-relaxed font-normal">
                      {req.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 self-start shrink-0 font-mono text-[10px]">
                  <span className={`px-2 py-0.5 rounded border uppercase tracking-wider font-semibold ${getPriorityStyle(req.priority)}`}>
                    {req.priority}
                  </span>
                  <span className={`px-2 py-0.5 rounded border tracking-tight font-semibold ${compBadge.style}`}>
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
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#F0EEF9] dark:bg-[#252522]/50 border border-[#2146E8]/20 dark:border-[#3B62FF]/20 text-xs text-[#101C3B] dark:text-[#F2F0EA]">
                    <Layers className="w-3.5 h-3.5 text-[#2146E8] dark:text-[#3B62FF] shrink-0" aria-hidden="true" />
                    <span className="font-mono text-[11px] text-[#64748B] dark:text-[#A7A49C]">Repeated Request:</span>
                    <span className="font-mono text-[11px] text-[#2146E8] dark:text-[#3B62FF] font-semibold">{occText}</span>
                    <span className="text-[11px] text-[#64748B] dark:text-[#A7A49C] hidden sm:inline">({linkedDup.consolidatedStatement})</span>
                  </div>
                );
              })()}

              {/* Card Footer: Category & Evidence Trigger */}
              <div className="flex items-center justify-between pt-2.5 border-t border-[#E5E3DC] dark:border-white/[0.08] text-xs">
                <div className="flex items-center gap-1.5 text-[11px] text-[#64748B] dark:text-[#A7A49C] font-mono">
                  <Tag className="w-3 h-3 text-[#94A3B8] dark:text-[#71716D]" aria-hidden="true" />
                  <span>{req.category}</span>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenEvidence(req)}
                  aria-label={`View evidence citations for requirement: ${req.title}`}
                  className="inline-flex items-center gap-1.5 text-xs text-[#2146E8] dark:text-[#3B62FF] hover:text-[#1A38BA] dark:hover:text-[#5B7FFF] transition cursor-pointer font-semibold focus-ring px-2.5 py-1 rounded-lg hover:bg-[#F0EEF9] dark:hover:bg-white/5"
                >
                  <Quote className="w-3 h-3 text-[#2146E8] dark:text-[#3B62FF]" aria-hidden="true" />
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
