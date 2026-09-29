export interface ReconciliationModelOption {
  key: string;
  name: string;
  tag: "Primary" | "Candidate";
  role: string;
  description: string;
}

/**
 * Valid candidate models matching the production Gemini reconciliation pipeline in lib/gemini.ts.
 * Surfaced honestly to users without hardcoding or synthetic metrics.
 */
export const CONFIGURED_RECONCILIATION_MODELS: ReconciliationModelOption[] = [
  {
    key: "gemini-2.5-flash",
    name: "Gemini 2.5 Flash",
    tag: "Primary",
    role: "Primary Inference Target",
    description: "Multimodal foundation model optimized for low-latency directive extraction and reasoning.",
  },
  {
    key: "gemini-3.6-flash",
    name: "Gemini 3.6 Flash",
    tag: "Candidate",
    role: "Failover Candidate 1",
    description: "Automated failover candidate invoked if primary exceeds 14s timeout threshold.",
  },
  {
    key: "gemini-3.1-flash-lite",
    name: "Gemini 3.1 Flash Lite",
    tag: "Candidate",
    role: "Failover Candidate 2",
    description: "High-throughput fallback model ensuring continuity within the 26.5s budget.",
  },
  {
    key: "gemini-flash-lite-latest",
    name: "Gemini Flash Lite (Latest)",
    tag: "Candidate",
    role: "Failover Candidate 3",
    description: "Resilient fallback endpoint providing high availability under upstream load.",
  },
];
