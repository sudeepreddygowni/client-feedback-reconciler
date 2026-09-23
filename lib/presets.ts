export interface DemoPreset {
  id: string;
  name: string;
  category: string;
  description: string;
  projectContext: string;
  rawFeedback: string;
  expectedHighlights: string[];
}

export const DEMO_PRESETS: DemoPreset[] = [
  {
    id: "preset-saas-redesign",
    name: "SaaS Landing Page Redesign",
    category: "Web Development",
    description: "Temporal color changes, direct pricing contradictions, and hero prominence requests.",
    projectContext: "B2B Analytics SaaS Marketing Homepage Redesign",
    rawFeedback: `Hey! Reviewed the homepage staging link with the leadership team. Quick batch of thoughts:

Make the hero section bigger and give it more visual punch.
CTA isn't visible enough right now. Move CTA closer to heading.
Actually keep the whole design minimal and uncluttered.
Can we use the old navy blue for the buttons?
Actually wait, looking at it again on my desktop, the new electric blue looks much better. Let's stick with that.
Remove the pricing table entirely from the home page.
Wait, scratch that, keep pricing but make it smaller with only 2 tiers instead of 4.
Fix the footer copyright year to 2025.
Make sure the CTA button stands out more against the background.`,
    expectedHighlights: [
      "Contradiction: Remove pricing vs. Keep pricing smaller (Unresolved)",
      "Temporal change: Old blue vs. New electric blue",
      "Duplicate: CTA visibility requested twice (Messages 2 & 9)",
      "Stylistic tension: 'Bigger visual punch' vs. 'Keep design minimal'",
      "Clear requirement: Update footer copyright year",
    ],
  },
  {
    id: "preset-mobile-app",
    name: "Mobile App Revision",
    category: "UI/UX & Mobile",
    description: "Repeated layout feedback, dark mode ambiguity, and checkout flow scope creep.",
    projectContext: "iOS/Android Fitness & Nutrition Tracking App",
    rawFeedback: `Hey, quick feedback on the latest TestFlight build:

1. The bottom navigation bar is too cramped on smaller iPhones. Need more padding between icons.
2. The progress circle on dashboard isn't updating smoothly when tapping logs.
3. Make the dark mode feel way more modern and sleek.
4. The bottom nav bar really feels crowded, please space out the 5 icons.
5. In the workout summary screen, hide the calorie burn metric for casual users.
6. Actually, keep calories visible everywhere because that's our core marketing promise!
7. Can you also quickly add Apple Pay and Google Pay one-tap checkout to the nutrition subscription modal?
8. Need the bottom bar buttons to have more breathing room.`,
    expectedHighlights: [
      "Duplicate: Bottom nav spacing requested 3 times (Messages 1, 4 & 8)",
      "Contradiction: Hide calories vs. Keep calories visible everywhere (Messages 5 & 6)",
      "Ambiguity: 'Make dark mode feel way more modern and sleek' (Subjective trap)",
      "Scope alert: Adding Apple Pay & Google Pay in a revision round",
      "Actionable bug: Dashboard progress circle animation lag",
    ],
  },
  {
    id: "preset-brand-refresh",
    name: "Brand & Logo Refresh",
    category: "Graphic & Brand Design",
    description: "Extreme subjective buzzwords ('make it pop'), conflicting typography, and asset format requests.",
    projectContext: "Fintech Startup Brand Identity & Logo Guidelines",
    rawFeedback: `Team gathered to review the 3 logo concepts:

- We love Concept 2, but it needs to pop much more. Give it that Silicon Valley luxury feel.
- The primary typeface feels too techy. Let's use a traditional serif font like Garamond.
- Actually, the serif font looks too old-fashioned. We need a clean, bold geometric sans-serif font.
- Export all logo lockups in transparent PNG, SVG, and high-res vector PDF.
- Make the icon mark 15% larger relative to the wordmark.
- Can we test it with a gold gradient?
- Just make sure the final logo looks cleaner and more prestigious.`,
    expectedHighlights: [
      "Contradiction: Traditional serif (Garamond) vs. Clean bold sans-serif",
      "Ambiguity 1: 'Needs to pop much more / Silicon Valley luxury feel'",
      "Ambiguity 2: 'Cleaner and more prestigious'",
      "Clear asset requirement: Export PNG, SVG, and PDF lockups",
      "Clear geometric requirement: Icon mark 15% larger relative to wordmark",
    ],
  },
];
