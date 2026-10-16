import React from "react";
import { Layers } from "lucide-react";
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
          className="bg-white dark:bg-[#1B1B19] border border-[#E5E3DC] dark:border-white/[0.08] hover:border-[#CBD5E1] dark:hover:border-white/20 rounded-2xl p-5 sm:p-6 transition-all duration-150 space-y-4 print-break-inside-avoid text-[#101C3B] dark:text-[#F2F0EA] shadow-sm"
        >
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E5E3DC] dark:border-white/[0.08] pb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 rounded-lg bg-[#F0EEF9] dark:bg-[#252522] border border-[#2146E8]/20 dark:border-[#3B62FF]/30 flex items-center justify-center text-[#2146E8] dark:text-[#90B0FF] shrink-0">
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#64748B] dark:text-[#A7A49C] block">
                  Consolidated Task
                </span>
                <h4 className="text-sm sm:text-base font-semibold text-[#101C3B] dark:text-[#F2F0EA]">
                  {dup.consolidatedStatement}
                </h4>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-center">
              <span className="text-[11px] font-mono text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-emerald-700 font-semibold">
                Maps to: {dup.canonicalRequirementId}
              </span>
            </div>
          </div>

          {/* Occurrences Collapsed */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono font-semibold text-[#64748B] dark:text-[#A7A49C] uppercase tracking-wider">
                Repeated Mentions ({dup.occurrences.length} occurrences collapsed):
              </span>
              <span className="text-[10px] text-[#64748B] dark:text-[#A7A49C] font-mono">
                Consolidated to avoid duplicate tickets
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {dup.occurrences.map((occ, idx) => (
                <div
                  key={idx}
                  className="bg-[#F7F6F2] dark:bg-[#111110] border border-[#E5E3DC] dark:border-white/[0.08] rounded-xl p-3 text-xs text-[#101C3B] dark:text-[#F2F0EA] space-y-2"
                >
                  <div className="flex items-center justify-between text-[11px] text-[#64748B] dark:text-[#A7A49C] font-mono">
                    <span className="text-[#101C3B] dark:text-[#F2F0EA] font-semibold">Mention #{idx + 1}</span>
                    <span className="bg-white dark:bg-[#252522] text-[#101C3B] dark:text-[#F2F0EA] px-2 py-0.5 rounded border border-[#E5E3DC] dark:border-white/[0.08] font-medium">
                      Msg #{occ.messageIndex}
                    </span>
                  </div>
                  <p className="italic text-[#475569] dark:text-[#D5D3CC] text-xs leading-relaxed bg-white dark:bg-[#1B1B19] p-2.5 rounded-lg border border-[#E5E3DC] dark:border-white/[0.08]">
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
