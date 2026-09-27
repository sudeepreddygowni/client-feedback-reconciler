"use client";

import React, { useEffect, useState } from "react";
import { PRODUCT_CONFIG } from "@/lib/config/product";

interface PreloaderProps {
  onComplete?: () => void;
}

export const Preloader: React.FC<PreloaderProps> = ({ onComplete }) => {
  const [stage, setStage] = useState<"initial" | "brand" | "fade" | "done">("initial");

  useEffect(() => {
    // Respect reduced motion
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion) {
      setStage("done");
      onComplete?.();
      return;
    }

    // Sequence: 100ms -> brand, 500ms -> fade, 750ms -> done
    const t1 = setTimeout(() => setStage("brand"), 80);
    const t2 = setTimeout(() => setStage("fade"), 550);
    const t3 = setTimeout(() => {
      setStage("done");
      onComplete?.();
    }, 780);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [onComplete]);

  if (stage === "done") return null;

  return (
    <div
      aria-hidden="true"
      onClick={() => {
        setStage("done");
        onComplete?.();
      }}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#090a0c] cursor-pointer transition-opacity duration-300 ease-out select-none ${
        stage === "fade" ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <div className="flex flex-col items-center space-y-3">
        {/* Subtle technical status label */}
        <div
          className={`font-mono text-[10px] uppercase tracking-widest text-zinc-500 transition-all duration-300 ${
            stage === "brand" ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
          }`}
        >
          <span>Deterministic Reconciliation Core</span>
        </div>

        {/* RESOLV Wordmark */}
        <div
          className={`transition-all duration-400 ease-out ${
            stage === "brand"
              ? "opacity-100 scale-100 blur-0"
              : "opacity-0 scale-95 blur-sm"
          }`}
        >
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-100 font-sans">
              {PRODUCT_CONFIG.appName}
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          </div>
        </div>

        {/* Formal product subtitle */}
        <div
          className={`font-mono text-[11px] text-zinc-500 tracking-wide transition-all duration-300 delay-100 ${
            stage === "brand" ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1"
          }`}
        >
          <span>{PRODUCT_CONFIG.formalName}</span>
        </div>
      </div>
    </div>
  );
};

export default Preloader;
