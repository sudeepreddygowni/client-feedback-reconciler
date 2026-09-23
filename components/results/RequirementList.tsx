import React, { useState } from "react";
import { CheckCircle, Filter, Quote, Tag } from "lucide-react";
import { RequirementItem } from "@/lib/schemas/reconciliation";

interface RequirementListProps {
  requirements: RequirementItem[];
  onOpenEvidence: (req: RequirementItem) => void;
}

export const RequirementList: React.FC<RequirementListProps> = ({
  requirements,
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
        return "bg-rose-500/10 text-rose-400 border-rose-500/20";
      case "medium":
        return "bg-amber-500/10 text-amber-400 border-amber-500/20";
      case "low":
        return "bg-zinc-800 text-zinc-300 border-zinc-700";
    }
  };

  const getComplexityBadge = (complexity: RequirementItem["complexity"]) => {
    switch (complexity) {
      case "quick_fix":
        return { label: "Quick Fix", style: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" };
      case "moderate":
        return { label: "Moderate", style: "text-sky-400 bg-sky-500/10 border-sky-500/20" };
      case "major_rework":
        return { label: "Major Rework", style: "text-purple-400 bg-purple-500/10 border-purple-500/20" };
    }
  };

  return (
    <div className="space-y-4">
      {/* Category Filter Pills */}
      {categories.length > 2 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
          <Filter className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 rounded-full whitespace-nowrap transition ${
                selectedCategory === cat
                  ? "bg-emerald-500 text-zinc-950 font-medium"
                  : "bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800"
              }`}
            >
              {cat === "all" ? `All Tasks (${requirements.length})` : cat}
            </button>
          ))}
        </div>
      )}

      {/* Requirement Cards */}
      <div className="space-y-3">
        {filtered.map((req) => {
          const compBadge = getComplexityBadge(req.complexity);
          return (
            <div
              key={req.id}
              className="bg-zinc-950/70 border border-zinc-800 hover:border-zinc-700/80 rounded-xl p-4 sm:p-5 transition shadow-sm space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
                    <CheckCircle className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-zinc-100 leading-snug">
                      {req.title}
                    </h4>
                    <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                      {req.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 self-start shrink-0">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-medium border ${getPriorityStyle(req.priority)}`}>
                    {req.priority.toUpperCase()}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-medium border ${compBadge.style}`}>
                    {compBadge.label}
                  </span>
                </div>
              </div>

              {/* Card Footer: Category & Evidence trigger */}
              <div className="flex items-center justify-between pt-2 border-t border-zinc-900 text-xs text-zinc-400">
                <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                  <Tag className="w-3 h-3 text-zinc-400" />
                  <span>{req.category}</span>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenEvidence(req)}
                  className="inline-flex items-center gap-1.5 text-xs text-emerald-400/90 hover:text-emerald-300 transition font-medium"
                >
                  <Quote className="w-3 h-3" />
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
