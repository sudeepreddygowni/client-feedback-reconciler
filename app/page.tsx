import React from "react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { HeroSection } from "@/components/landing/HeroSection";
import { ScannerShowcase } from "@/components/landing/ScannerShowcase";
import { ScrollManifestoAndMetrics } from "@/components/landing/ScrollManifestoAndMetrics";
import { FeaturePanels } from "@/components/landing/FeaturePanels";
import { WorkflowDemo } from "@/components/landing/WorkflowDemo";
import { HumanReviewGrid } from "@/components/landing/HumanReviewGrid";
import { LandingFAQ } from "@/components/landing/LandingFAQ";
import { FinalCTA } from "@/components/landing/FinalCTA";
import { LandingAgentWrapper } from "@/components/landing/LandingAgentWrapper";

export default function HomePage() {
  return (
    <div className="reconciler-shell min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1">
        <HeroSection />
        <ScannerShowcase />
        <ScrollManifestoAndMetrics />
        <FeaturePanels />
        <WorkflowDemo />
        <HumanReviewGrid />
        <LandingFAQ />
        <FinalCTA />
      </main>
      <SiteFooter />
      <LandingAgentWrapper />
    </div>
  );
}
