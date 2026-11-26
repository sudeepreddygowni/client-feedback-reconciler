"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ReconcileAgent } from "@/components/agent/ReconcileAgent";

export const LandingAgentWrapper: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();

  // Backward compatibility for legacy /#workspace bookmark links
  useEffect(() => {
    if (window.location.hash === "#workspace") {
      router.replace("/workspace");
    }
  }, [router]);

  return (
    <ReconcileAgent
      reconciliation={null}
      isOpen={isOpen}
      onToggle={() => setIsOpen((v) => !v)}
      onClose={() => setIsOpen(false)}
    />
  );
};
