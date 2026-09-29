/**
 * Source of truth for Gemini models in the Client Feedback Reconciler.
 * 
 * Only models that are verified active in the production environment are marked as verified.
 * Deprecated or unavailable models (e.g. gemini-2.5-flash which returns 404 for new users)
 * are excluded.
 */

export type ModelProvider = "google";

export interface ReconciliationModel {
  id: string;
  displayName: string;
  provider: ModelProvider;
  capabilities: {
    text: boolean;
    image: boolean;
    audio: boolean;
  };
  tier: "primary" | "fast" | "failover";
  status: "verified" | "available" | "fallback";
  description: string;
}

/**
 * Allowlist of valid Gemini model IDs accepted by the server.
 * Any model requested outside this list is rejected by Zod validation.
 */
export const ALLOWED_MODEL_IDS = [
  "gemini-flash-lite-latest",
  "gemini-3.1-flash-lite",
  "gemini-3.6-flash",
  "gemini-flash-latest",
] as const;

export type AllowedModelId = (typeof ALLOWED_MODEL_IDS)[number];

export function isValidModelId(id: string): id is AllowedModelId {
  return (ALLOWED_MODEL_IDS as readonly string[]).includes(id);
}

/**
 * Production model catalog surfaced to the workspace model selector.
 * Directly corresponds to the backend failover cascade in lib/gemini.ts.
 */
export const SUPPORTED_MODELS: ReconciliationModel[] = [
  {
    id: "gemini-flash-lite-latest",
    displayName: "Gemini Flash Lite (Active)",
    provider: "google",
    capabilities: { text: true, image: false, audio: false },
    tier: "primary",
    status: "verified",
    description: "Active primary production model. Fast, lightweight, and resilient against upstream 503 spikes.",
  },
  {
    id: "gemini-3.1-flash-lite",
    displayName: "Gemini 3.1 Flash Lite",
    provider: "google",
    capabilities: { text: true, image: false, audio: false },
    tier: "fast",
    status: "verified",
    description: "Verified fast candidate with high-throughput response formatting and low latency.",
  },
  {
    id: "gemini-3.6-flash",
    displayName: "Gemini 3.6 Flash",
    provider: "google",
    capabilities: { text: true, image: false, audio: false },
    tier: "failover",
    status: "available",
    description: "High-capacity reasoning candidate invoked automatically if budget permits.",
  },
  {
    id: "gemini-flash-latest",
    displayName: "Gemini Flash (Latest)",
    provider: "google",
    capabilities: { text: true, image: false, audio: false },
    tier: "failover",
    status: "fallback",
    description: "Resilient fallback endpoint in the automated failover sequence.",
  },
];

export const DEFAULT_MODEL_ID: AllowedModelId = "gemini-flash-lite-latest";

export function getModelById(id: string): ReconciliationModel {
  return SUPPORTED_MODELS.find((m) => m.id === id) || SUPPORTED_MODELS[0];
}

// Aliases for compatibility
export type ReconciliationModelOption = ReconciliationModel;
export const CONFIGURED_RECONCILIATION_MODELS = SUPPORTED_MODELS;

