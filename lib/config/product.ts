/**
 * Product Naming Architecture Configuration
 *
 * This centralizes the formal project name (YIIC 8.0 submission) and the
 * configurable product name / wordmark placeholder.
 *
 * DO NOT hardcode random names throughout the UI.
 * Modify this configuration to test or update product branding.
 */

export const PRODUCT_CONFIG = {
  // Configurable application name (placeholder: RESOLV)
  appName: "RESOLV",

  // Formal project name registered with YIIC 8.0
  formalName: "Client Feedback Reconciler",

  // Editorial category subtitle
  tagline: "Feedback Reconciliation Workspace",

  // Short elevator proposition
  description:
    "Converts messy, contradictory client feedback into structured, evidence-backed revision briefs with human-in-the-loop decision control.",

  // Competition & evaluation metadata (presented subtly in footer/drawer, not dominating header)
  competitionTrack: "YIIC 8.0 by Scaler",

  // Safety & verification badge
  humanInTheLoopLabel: "Human-in-the-Loop Decision Control",
  humanInTheLoopShort: "Human-in-the-Loop",
} as const;
