import React from "react";
import { X, Quote, CheckCircle2 } from "lucide-react";
import { RequirementItem } from "@/lib/schemas/reconciliation";

interface EvidenceModalProps {
  requirement: RequirementItem | null;
  onClose: () => void;
}

export const EvidenceModal: React.FC<EvidenceModalProps> = ({ requirement, onClose }) => {
  if (!requirement) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl max-w-xl w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-zinc-800 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                {requirement.id}
              </span>
              <span className="text-xs text-zinc-400">{requirement.category}</span>
            </div>
            <h3 className="text-base font-semibold text-zinc-100 mt-1">
              {requirement.title}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-zinc-400 hover:text-zinc-200 p-1 rounded-lg hover:bg-zinc-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Evidence Citations */}
        <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300 uppercase tracking-wider">
            <Quote className="w-3.5 h-3.5 text-emerald-400" />
            <span>Traceable Supporting Evidence ({requirement.evidence.length} citations)</span>
          </div>

          {requirement.evidence.map((ev, idx) => (
            <div
              key={idx}
              className="bg-zinc-950 border border-zinc-800 rounded-lg p-3.5 space-y-2 text-xs"
            >
              <div className="flex items-center justify-between text-zinc-400 font-mono text-[11px]">
                <span className="text-emerald-400 font-semibold">Citation #{idx + 1}</span>
                <span className="bg-zinc-800 px-2 py-0.5 rounded">Origin: Message #{ev.messageIndex}</span>
              </div>

              <div className="bg-zinc-900/80 p-2.5 rounded border border-zinc-800 text-zinc-200 italic leading-relaxed">
                "{ev.quote}"
              </div>

              {ev.contextNote && (
                <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                  <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                  <span>{ev.contextNote}</span>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="pt-2 border-t border-zinc-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-200 transition"
          >
            Close Evidence Audit
          </button>
        </div>
      </div>
    </div>
  );
};
