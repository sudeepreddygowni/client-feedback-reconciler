import type { StaggeredMenuItem, StaggeredMenuSocialItem } from "@/components/reactbits/StaggeredMenu";

export interface InformationalNavItem extends StaggeredMenuItem {
  description?: string;
  badge?: string;
}

/**
 * Informational navigation destinations for the StaggeredMenu.
 * Differentiated from the landing-page section links in the LiquidGlassNavbar.
 */
export const INFORMATIONAL_NAV_ITEMS: InformationalNavItem[] = [
  {
    label: "Brief",
    ariaLabel: "Project Brief: Purpose, Target Audience, and Scope",
    link: "/brief",
    description: "Purpose, target audience, and MVP boundaries",
  },
  {
    label: "Why It Exists",
    ariaLabel: "Why It Exists: The Problem with Fragmented Client Feedback",
    link: "/why",
    description: "The fragmentation trap and why generic chat AI fails",
  },
  {
    label: "How It Works",
    ariaLabel: "How It Works: The 5-Stage Reconciler Engine",
    link: "/how-it-works",
    description: "From messy feedback to an actionable revision brief",
  },
  {
    label: "FAQ",
    ariaLabel: "Frequently Asked Questions",
    link: "/faq",
    description: "Strict facts on privacy, storage, models, and limits",
  },
  {
    label: "Limitations",
    ariaLabel: "Limitations and Supervisory Principles",
    link: "/limitations",
    description: "Supervisory boundaries and AI fallibility safeguards",
  },
];

/**
 * Reference links displayed in the StaggeredMenu footer drawer.
 */
export const STAGGERED_SOCIAL_ITEMS: StaggeredMenuSocialItem[] = [
  { label: "YIIC 8.0 Scaler Track", link: "https://scaler.com" },
  { label: "Google Gemini API", link: "https://ai.google.dev" },
  { label: "Deterministic Relational Core", link: "https://github.com" },
];
