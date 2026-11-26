import React, { Suspense } from "react";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { WorkspaceClient } from "@/components/workspace/WorkspaceClient";

export const metadata: Metadata = {
  title: "Reconciler – Workspace",
  description:
    "Analyze fragmented client feedback, inspect verbatim source evidence, and export structured revision briefs.",
};

export default function WorkspacePage() {
  return (
    <div className="reconciler-shell min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="wrap" style={{ padding: "48px 24px" }}>
              <p className="mono mut">Loading workspace…</p>
            </div>
          }
        >
          <WorkspaceClient />
        </Suspense>
      </main>
    </div>
  );
}
