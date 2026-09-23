import React from "react";
import { CopyCheck, Layers } from "lucide-react";
import { DuplicateItem } from "@/lib/schemas/reconciliation";

interface DuplicateListProps {
  duplicates: DuplicateItem[];
}

export const DuplicateList: React.FC<DuplicateListProps> = ({ duplicates }) => {
  return (
    <div className="space-y-3">
      {duplicates.map((dup) => (
        <div
          key={dup.id}
          className="bg-zinc-950/70 border border-zinc-800 rounded-xl p-5 shadow-sm space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-300 shrink-0">
                <CopyCheck className="w-3.5 h-3.5" />
              </div>
              <h4 className="text-sm font-semibold text-zinc-100">
                {dup.consolidatedStatement}
              </h4>
            </div>

            <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 self-start">
              Maps to: {dup.canonicalRequirementId}
            </span>
          </div>

          <div className="space-y-1.5 pt-1">
            <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
              Repeated Mentions ({dup.occurrences.length} occurrences collapsed):
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {dup.occurrences.map((occ, idx) => (
                <div
                  key={idx}
                  className="bg-zinc-900/80 border border-zinc-800/80 rounded-lg p-2.5 text-xs text-zinc-300 space-y-1"
                >
                  <div className="flex items-center justify-between text-[10px] text-zinc-400 font-mono">
                    <span>Occurrence #{idx + 1}</span>
                    <span className="bg-zinc-800 px-1 rounded">Msg #{occ.messageIndex}</span>
                  </div>
                  <p className="italic text-zinc-300">"{occ.quote}"</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
