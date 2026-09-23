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
          className="bg-[#111315] border border-white/[0.08] hover:border-white/[0.14] rounded-xl p-5 sm:p-6 transition-all duration-150 space-y-4"
        >
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.06] pb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 rounded-md bg-zinc-800/80 border border-zinc-700/60 flex items-center justify-center text-zinc-300 shrink-0">
                <Layers className="w-3.5 h-3.5" />
              </div>
              <div>
                <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-zinc-400 block">
                  Consolidated Task
                </span>
                <h4 className="text-sm sm:text-base font-semibold text-zinc-100">
                  {dup.consolidatedStatement}
                </h4>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-center">
              <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-md border border-emerald-500/20 font-medium">
                Maps to: {dup.canonicalRequirementId}
              </span>
            </div>
          </div>

          {/* Occurrences Collapsed */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono font-medium text-zinc-400 uppercase tracking-wider">
                Repeated Mentions ({dup.occurrences.length} occurrences collapsed):
              </span>
              <span className="text-[10px] text-zinc-500 font-mono">
                Consolidated to avoid duplicate tickets
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {dup.occurrences.map((occ, idx) => (
                <div
                  key={idx}
                  className="bg-[#16181b] border border-white/[0.06] rounded-lg p-3 text-xs text-zinc-300 space-y-2"
                >
                  <div className="flex items-center justify-between text-[11px] text-zinc-400 font-mono">
                    <span className="text-zinc-300 font-medium">Mention #{idx + 1}</span>
                    <span className="bg-zinc-800/80 text-zinc-300 px-2 py-0.5 rounded border border-zinc-700/60">
                      Msg #{occ.messageIndex}
                    </span>
                  </div>
                  <p className="italic text-zinc-300 text-xs leading-relaxed bg-[#090a0c]/60 p-2 rounded border border-white/[0.04]">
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
