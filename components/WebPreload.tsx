'use client';

import React, { useEffect, useState, useRef, useMemo } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';

export interface WebPreloadProps {
  /**
   * Primary brand title to display. Defaults to "CLIENT FEEDBACK RECONCILER".
   */
  brandName?: string;

  /**
   * Taglines to cycle through in the subtle text animation.
   * Defaults to:
   * 1. "Make uncertainty visible."
   * 2. "Turn scattered feedback into clear next actions."
   */
  taglines?: string[];

  /**
   * Alias for taglines for backward compatibility.
   */
  slogans?: string[];

  /**
   * Interval in ms between tagline cycles. Default is 1600ms.
   */
  sloganIntervalMs?: number;

  /**
   * Duration in ms on desktop before exit sequence begins. Default is 1200ms.
   */
  desktopDurationMs?: number;

  /**
   * Duration in ms on mobile before exit sequence begins. Default is 1100ms.
   */
  mobileDurationMs?: number;

  /**
   * Optional callback when exit animation finishes and overlay is unmounted.
   */
  onComplete?: () => void;
}

const DEFAULT_TAGLINES = [
  'Make uncertainty visible.',
  'Turn scattered feedback into clear next actions.',
];

export function WebPreload({
  brandName = 'CLIENT FEEDBACK RECONCILER',
  taglines,
  slogans,
  sloganIntervalMs = 1600,
  desktopDurationMs = 1200,
  mobileDurationMs = 1100,
  onComplete,
}: WebPreloadProps) {
  const activeTaglines = useMemo(() => {
    if (taglines && taglines.length > 0) return taglines;
    if (slogans && slogans.length > 0) return slogans;
    return DEFAULT_TAGLINES;
  }, [taglines, slogans]);

  const [taglineIndex, setTaglineIndex] = useState(0);
  const [isExiting, setIsExiting] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const reducedMotion = useReducedMotion();
  const completedRef = useRef(false);

  // Split title into words and characters for tokenized staggered entry
  const words = useMemo(() => brandName.split(' '), [brandName]);
  const currentTagline = activeTaglines[taglineIndex] || activeTaglines[0] || '';

  const handleFinish = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setIsDismissed(true);

    if (typeof window !== 'undefined') {
      try {
        sessionStorage.setItem('cfr_preloader_viewed', 'true');
      } catch {
        // Ignore private browsing storage quota errors
      }
    }

    if (typeof document !== 'undefined') {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    }

    // Refresh GSAP ScrollTrigger so downstream animations measure accurate bounds
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('resize'));
      if ((window as any).ScrollTrigger && typeof (window as any).ScrollTrigger.refresh === 'function') {
        (window as any).ScrollTrigger.refresh();
      }
    }

    onComplete?.();
  };

  useEffect(() => {
    // Session Caching: bypass preloader on repeat visits in the same session
    // (unless ?preload=true is explicitly set in query string for testing/review)
    if (typeof window !== 'undefined') {
      try {
        const forcePreload = window.location.search.includes('preload=true');
        if (!forcePreload && sessionStorage.getItem('cfr_preloader_viewed') === 'true') {
          handleFinish();
          return;
        }
      } catch {
        // Ignore storage access errors
      }
    }

    // Lock background scroll during preloader
    if (typeof document !== 'undefined') {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    }

    // Accessible reduced-motion handling: exit rapidly without motion
    if (reducedMotion) {
      const rmTimer = setTimeout(() => {
        setIsExiting(true);
      }, 200);
      return () => {
        clearTimeout(rmTimer);
        if (typeof document !== 'undefined') {
          document.body.style.overflow = '';
          document.documentElement.style.overflow = '';
        }
      };
    }

    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    const duration = isMobile ? mobileDurationMs : desktopDurationMs;

    // Optional subtle tagline cycle if preloader stays longer
    const taglineTimer = setInterval(() => {
      setTaglineIndex(prev => (prev + 1) % activeTaglines.length);
    }, sloganIntervalMs);

    // Trigger exit transition after specified duration
    const exitTimer = setTimeout(() => {
      setIsExiting(true);
    }, duration);

    // Bounded safety timeout: ensure preloader NEVER remains stuck
    const safetyTimer = setTimeout(() => {
      handleFinish();
    }, duration + 800);

    return () => {
      clearInterval(taglineTimer);
      clearTimeout(exitTimer);
      clearTimeout(safetyTimer);
      if (typeof document !== 'undefined') {
        document.body.style.overflow = '';
        document.documentElement.style.overflow = '';
      }
    };
  }, [
    desktopDurationMs,
    mobileDurationMs,
    sloganIntervalMs,
    activeTaglines.length,
    reducedMotion,
  ]);

  if (isDismissed) {
    return null;
  }

  // Split words into lines for dramatic two-line studio composition:
  // "CLIENT FEEDBACK" on Line 1, "RECONCILER" on Line 2
  const isDefaultBrand = brandName === 'CLIENT FEEDBACK RECONCILER';
  const line1Words = isDefaultBrand ? words.slice(0, 2) : words.slice(0, Math.ceil(words.length / 2));
  const line2Words = isDefaultBrand ? words.slice(2) : words.slice(Math.ceil(words.length / 2));

  return (
    <AnimatePresence mode="wait" onExitComplete={handleFinish}>
      {!isExiting && (
        <motion.div
          key="web-preload-overlay"
          initial={{ y: 0, opacity: 1 }}
          exit={
            reducedMotion
              ? { opacity: 0, transition: { duration: 0.2 } }
              : {
                  y: '-100%',
                  transition: {
                    duration: 0.75,
                    ease: [0.76, 0, 0.24, 1], // Editorial cubic bezier curve
                  },
                }
          }
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center select-none overflow-hidden bg-[#08090B] text-zinc-100"
          role="status"
          aria-live="polite"
          data-testid="web-preload-overlay"
        >
          {/* Accessible announcement for screen readers */}
          <span className="sr-only">
            Loading Client Feedback Reconciler...
          </span>

          {/* Minimal Cinematic Content Canvas */}
          <div className="relative z-10 flex flex-col items-center justify-center text-center px-6 max-w-5xl mx-auto">
            
            {/* Top Atmospheric Studio Marker with Restrained Mint Accent Dot */}
            <motion.div
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.25, 1, 0.5, 1] }}
              className="inline-flex items-center gap-2 mb-6 sm:mb-8 text-[11px] font-mono tracking-[0.2em] uppercase text-zinc-500"
            >
              <span
                className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"
                aria-hidden="true"
                data-testid="mint-accent"
              />
              <span>STUDIO EDITION</span>
            </motion.div>

            {/* Monumental Typographic Brand Reveal */}
            <h1
              className="font-display font-extrabold tracking-[-0.035em] text-4xl sm:text-6xl md:text-7xl lg:text-8xl uppercase leading-[0.95] text-zinc-100 max-w-4xl"
              data-testid="preloader-heading"
            >
              {/* Line 1: CLIENT FEEDBACK */}
              <span className="block overflow-hidden mb-1 sm:mb-2">
                <motion.span
                  initial={reducedMotion ? { y: 0, opacity: 1 } : { y: '100%', opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{
                    duration: 0.7,
                    ease: [0.25, 1, 0.5, 1],
                  }}
                  className="block"
                >
                  {line1Words.map((word, wIdx) => (
                    <span
                      key={wIdx}
                      className="inline-block whitespace-nowrap mr-[0.28em] last:mr-0"
                    >
                      {Array.from(word).map((char, cIdx) => (
                        <span key={cIdx} className="inline-block">
                          {char}
                        </span>
                      ))}
                    </span>
                  ))}
                </motion.span>
              </span>

              {/* Line 2: RECONCILER */}
              {line2Words.length > 0 && (
                <span className="block overflow-hidden">
                  <motion.span
                    initial={reducedMotion ? { y: 0, opacity: 1 } : { y: '100%', opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{
                      duration: 0.75,
                      delay: reducedMotion ? 0 : 0.08,
                      ease: [0.25, 1, 0.5, 1],
                    }}
                    className="block text-[#2146E8] dark:text-[#3B62FF]"
                  >
                    {line2Words.map((word, wIdx) => (
                      <span
                        key={wIdx}
                        className="inline-block whitespace-nowrap mr-[0.28em] last:mr-0"
                      >
                        {Array.from(word).map((char, cIdx) => (
                          <span key={cIdx} className="inline-block">
                            {char}
                          </span>
                        ))}
                      </span>
                    ))}
                  </motion.span>
                </span>
              )}
            </h1>

            {/* Subtle Poetic Tagline: Understated editorial sub-note */}
            <motion.div
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.6,
                delay: reducedMotion ? 0 : 0.25,
                ease: [0.25, 1, 0.5, 1],
              }}
              className="mt-6 sm:mt-8 flex items-center justify-center overflow-hidden"
            >
              <p
                className="font-editorial italic text-base sm:text-lg md:text-xl text-zinc-400 text-center tracking-normal font-normal"
                data-testid="preloader-tagline"
              >
                {currentTagline}
              </p>
            </motion.div>

          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default WebPreload;
