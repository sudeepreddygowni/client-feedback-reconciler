import { constructPrompt } from "../lib/prompt";
import { callGeminiReconciliation } from "../lib/gemini";
import { ReconciledFeedbackSchema } from "../lib/schemas/reconciliation";
import { normalizeReconciliation } from "../lib/reconciliation/postProcessing";

interface TestCase {
  id: string;
  name: string;
  feedback: string;
  context?: string;
  verify: (result: any) => { passed: boolean; details: string };
}

const TEST_CASES: TestCase[] = [
  {
    id: "TEST 003",
    name: "Hard Contradiction (Remove vs Keep Pricing)",
    feedback: `1. Remove the pricing section from the homepage.
2. We need to add customer testimonials right under the hero.
3. Keep the pricing section on the homepage, our users need to see prices immediately.`,
    verify: (res) => {
      const hasConflict = res.conflicts?.length >= 1;
      const isUnresolved = res.conflicts?.every(
        (c: any) => c.resolutionStatus === "unresolved_requires_client_decision"
      );
      const hasPricingConflict = res.conflicts?.some(
        (c: any) => /pricing/i.test(c.topic) || /pricing/i.test(c.earlierInstruction?.statement) || /pricing/i.test(c.laterInstruction?.statement)
      );
      const passed = hasConflict && isUnresolved && hasPricingConflict;
      return {
        passed,
        details: `Conflicts=${res.conflicts?.length}, Unresolved=${isUnresolved}, Topics=${res.conflicts?.map((c: any) => c.topic).join(", ")}`,
      };
    },
  },
  {
    id: "TEST 005",
    name: "Duplicate vs Compatible Constraints",
    feedback: `1. Make the pricing less prominent.
2. Update the header navigation links.
3. Ensure pricing remains available for enterprise clients.
4. Reduce visual emphasis on the pricing table.`,
    verify: (res) => {
      const hasDup = res.duplicates?.length >= 1 || res.relationships?.some((r: any) => r.type === "DUPLICATE");
      const passed = hasDup;
      return {
        passed,
        details: `Duplicates=${res.duplicates?.length}, RelDuplicates=${res.relationships?.filter((r: any) => r.type === "DUPLICATE").length}, Requirements=${res.requirements?.length}`,
      };
    },
  },
  {
    id: "TEST 007",
    name: "Atomic Requirements Preserved Across Stylistic Tensions",
    feedback: `1. Make the cards feel more energetic.
2. Add some motion when a workout is completed.
3. Keep the interface calm and professional.
4. Nothing too flashy.
5. Don't make it feel like a game.
6. The completion animation should still feel noticeable.`,
    verify: (res) => {
      const hasTension = res.tensions?.length >= 1;
      const energeticReq = res.requirements?.some(
        (r: any) => /energetic/i.test(r.title) || /energetic/i.test(r.description)
      );
      const motionReq = res.requirements?.some(
        (r: any) => /motion|animation/i.test(r.title) || /motion|animation/i.test(r.description)
      );
      const calmReq = res.requirements?.some(
        (r: any) => /calm|professional/i.test(r.title) || /calm|professional/i.test(r.description)
      );
      const passed = hasTension && energeticReq && motionReq && calmReq;
      return {
        passed,
        details: `Tensions=${res.tensions?.length}, Requirements=${res.requirements?.length}, EnergeticReq=${energeticReq}, MotionReq=${motionReq}, CalmReq=${calmReq}`,
      };
    },
  },
  {
    id: "TEST 008",
    name: "Zero Ungrounded Implementation Details",
    feedback: `1. Make the hero larger.
2. Increase the headline size slightly.
3. Give the CTA more visual prominence.
4. Keep the overall layout compact.
5. The page should still feel spacious.
6. Keep the navigation simple.`,
    verify: (res) => {
      const brief = res.clientRevisionBriefMarkdown || "";
      const qText = res.clarifications?.map((c: any) => c.question).join(" ") || "";
      const hasGrid = /structured grid/i.test(brief) || /structured grid/i.test(qText);
      const hasPadding = /generous padding/i.test(brief) || /generous padding/i.test(qText);
      const hasVerticalStacking = /vertical stacking/i.test(brief) || /vertical stacking/i.test(qText);
      const noUngrounded = !hasGrid && !hasPadding && !hasVerticalStacking;
      const hasTension = res.tensions?.length >= 1;
      const passed = noUngrounded && hasTension;
      return {
        passed,
        details: `Tensions=${res.tensions?.length}, Clarifications=${res.clarifications?.length}, NoUngroundedJargon=${noUngrounded}`,
      };
    },
  },
  {
    id: "TEST 012",
    name: "Temporal Evolution (12 Messages)",
    feedback: `1. Make the hero section bigger and prominent.
2. Enlarge the hero banner.
3. Add pricing comparison table.
4. Actually, let's keep the hero compact to save space.
5. On second thought, let's go with a large hero but not overwhelming.
6. Ensure mobile menu works smoothly.
7. Add FAQ section with 5 items.
8. Update testimonial photos to circles.
9. Use blue for all primary CTA buttons.
10. Switch primary CTA buttons to vibrant green.
11. Keep the interface clean, calm, and minimal.
12. Make the overall experience visually exciting, dynamic, and engaging.`,
    verify: (res) => {
      const hasTemporal = res.conflicts?.some((c: any) => c.conflictType === "temporal_change") || res.changedInstructions?.length >= 1;
      const hasConflict = res.conflicts?.length >= 1;
      const hasTension = res.tensions?.length >= 1;
      const passed = hasConflict && hasTension;
      return {
        passed,
        details: `Conflicts=${res.conflicts?.length}, Tensions=${res.tensions?.length}, TemporalEvolution=${hasTemporal}, Duplicates=${res.duplicates?.length}`,
      };
    },
  },
  {
    id: "TEST 015",
    name: "Realistic Freelancer Batch (40 Messages Stress Test)",
    feedback: [
      "1. Hey, just going through the draft site now.",
      "2. The hero image feels a little low resolution on my retina screen.",
      "3. Can we swap the hero image with the high-res TIFF from Dropbox?",
      "4. The headline should say 'Empowering Modern Creators'.",
      "5. Make the headline text bigger.",
      "6. Actually, let's make the headline 'Empower Your Creative Journey'.",
      "7. The subtitle underneath is good, keep that as is.",
      "8. The primary button should be bright blue.",
      "9. The primary button needs to link to /signup.",
      "10. Can we add a secondary button for 'Book a Demo'?",
      "11. Move the secondary button next to the primary button.",
      "12. Let's make the navbar sticky on scroll.",
      "13. In the navbar, remove the 'About Us' link.",
      "14. Change 'Pricing' in the navbar to 'Plans'.",
      "15. The logo in the header feels slightly too small.",
      "16. Please make the logo about 20% larger.",
      "17. For the feature section, we currently have 4 cards.",
      "18. Let's make it 3 columns instead of 4 so each card has more room.",
      "19. The icons on the feature cards should be duotone.",
      "20. Keep the feature section clean and uncluttered.",
      "21. Don't add too many hover effects on the cards, keep it simple.",
      "22. Actually, the client said the button must be dark green, not blue.",
      "23. So definitely use dark green for the primary CTA.",
      "24. In the pricing section, hide the Enterprise tier for now.",
      "25. We only want to show Starter and Pro tiers on the public page.",
      "26. Add a toggle for Monthly vs Annual billing.",
      "27. Show a 'Save 20%' badge on the Annual toggle.",
      "28. In the testimonials section, remove the quote from Dave.",
      "29. Replace Dave's quote with Sarah's quote from the PDF.",
      "30. The footer needs updated copyright year 2026.",
      "31. Add our Twitter/X link to the footer.",
      "32. Add LinkedIn link to the footer as well.",
      "33. Remove the Instagram link from the footer.",
      "34. The color of the footer should match the dark navy brand color.",
      "35. Can you make sure the font on mobile doesn't look too cramped?",
      "36. The overall page should look modern and innovative.",
      "37. Wait, scratch the dark green CTA, let's stick with the bright blue.",
      "38. Bright blue has better contrast with our background.",
      "39. Ensure the contact form has reCAPTCHA enabled.",
      "40. Thanks so much! Need this wrapped up by Friday.",
    ].join("\n"),
    context: "SaaS Creator Platform Landing Page",
    verify: (res) => {
      const hasReqs = res.requirements?.length >= 5;
      const hasConflicts = res.conflicts?.length >= 1;
      const hasSummary = res.summary?.totalMessagesAnalyzed >= 10;
      const passed = hasReqs && hasConflicts && hasSummary;
      return {
        passed,
        details: `Reqs=${res.requirements?.length}, Conflicts=${res.conflicts?.length}, Tensions=${res.tensions?.length}, Analyzed=${res.summary?.totalMessagesAnalyzed}`,
      };
    },
  },
];

async function runLiveVerification() {
  console.log("==================================================");
  console.log("RUNNING LIVE GEMINI PIPELINE REGRESSION VERIFICATION");
  console.log("==================================================\n");

  let allPassed = true;

  for (const tc of TEST_CASES) {
    console.log(`[START] ${tc.id}: ${tc.name}...`);
    const start = performance.now();
    try {
      const prompt = constructPrompt(tc.feedback, tc.context);
      const rawOutput = await callGeminiReconciliation(prompt);
      const parseStart = performance.now();
      const parsedJson = JSON.parse(rawOutput);
      const validated = ReconciledFeedbackSchema.parse(parsedJson);
      const normalized = normalizeReconciliation(validated, tc.feedback);
      const elapsed = Math.round(performance.now() - start);

      const check = tc.verify(normalized);
      const statusStr = check.passed ? "✔ PASS" : "✖ FAIL";
      if (!check.passed) allPassed = false;

      console.log(`  ${statusStr} [${tc.id}] (${elapsed}ms) - ${check.details}\n`);
    } catch (err: any) {
      allPassed = false;
      const elapsed = Math.round(performance.now() - start);
      console.log(`  ✖ FAIL [${tc.id}] (${elapsed}ms) - ERROR: ${err.message}\n`);
    }
  }

  console.log("==================================================");
  console.log(allPassed ? "ALL LIVE REGRESSION TESTS PASSED!" : "FAILURES DETECTED IN LIVE SUITE");
  console.log("==================================================");

  if (!allPassed) {
    process.exit(1);
  }
}

runLiveVerification();
