"use client";

import React from "react";
import { Layers, CheckCircle2 } from "lucide-react";
import { DuplicateItem } from "@/lib/schemas/reconciliation";

interface DuplicateListProps {
  duplicates: DuplicateItem[];
}

export const DuplicateList: React.FC<DuplicateListProps> = ({ duplicates }) => {
  return (
    <div className="space-y-4">
      {duplicates.map((dup) => (
        <div
          key={dup.id}
          className="bg-[#101215] border border-white/[0.08] hover:border-white/[0.14] rounded-2xl p-5 sm:p-6 transition-all space-y-4 shadow-xl"
        >
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.06] pb-3.5">
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-[#15181c] border border-white/[0.08] flex items-center justify-center text-emerald-400 shrink-0">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-zinc-400 block mb-0.5">
                  Consolidated Task
                </span>
                <h4 className="text-sm sm:text-base font-semibold text-zinc-100">
                  {dup.consolidatedStatement}
                </h4>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-center">
              <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20 font-medium">
                Maps to: {dup.canonicalRequirementId}
              </span>
            </div>
          </div>

          {/* Occurrences Collapsed */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono font-medium text-zinc-400 uppercase tracking-wider">
                Repeated Mentions ({dup.occurrences.length} occurrences collapsed):
              </span>
              <span className="text-[10px] text-zinc-500 font-mono">
                Consolidated to prevent ticket duplication
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {dup.occurrences.map((occ, idx) => (
                <div
                  key={idx}
                  className="bg-[#14161a] border border-white/[0.06] rounded-xl p-3.5 text-xs text-zinc-300 space-y-2"
                >
                  <div className="flex items-center justify-between text-[11px] text-zinc-400 font-mono">
                    <span className="text-zinc-300 font-medium">Mention #{idx + 1}</span>
                    <span className="bg-[#0c0d10] text-emerald-400 font-semibold px-2 py-0.5 rounded border border-white/[0.08]">
                      Message #{occ.messageIndex}
                    </span>
                  </div>
                  <p className="italic text-zinc-300 text-xs leading-relaxed bg-[#0a0b0d] p-2.5 rounded-lg border border-white/[0.04]">
                    &ldquo;{occ.quote}&rdquo;
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default DuplicateList;
