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
   * Duration in ms on desktop before exit sequence begins. Default is 3200ms.
   */
  desktopDurationMs?: number;

  /**
   * Duration in ms on mobile before exit sequence begins. Default is 3400ms.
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
  desktopDurationMs = 3200,
  mobileDurationMs = 3400,
  onComplete,
}: WebPreloadProps) {
  // Use taglines prop, slogans prop, or defaults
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
    // Lock background scroll during preloader
    if (typeof document !== 'undefined') {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    }

    // Accessible reduced-motion handling: exit rapidly without disorienting motion
    if (reducedMotion) {
      const rmTimer = setTimeout(() => {
        setIsExiting(true);
      }, 350);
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

    // Tagline cycle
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
    }, duration + 1500);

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
                    ease: [0.76, 0, 0.24, 1], // Framer cubic bezier curve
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

          {/* Centered content block */}
          <div className="relative z-10 flex flex-col items-center justify-center text-center px-4 max-w-4xl mx-auto -translate-y-2 sm:-translate-y-4">
            {/* Restrained mint-green status indicator consistent with landing page */}
            <div
              className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] text-[10px] sm:text-[11px] font-mono tracking-widest text-zinc-400 uppercase mb-6 select-none"
              data-testid="status-indicator"
            >
              <span
                className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"
                aria-hidden="true"
                data-testid="mint-accent"
              />
              <span>System Initializing</span>
            </div>

            {/* Main brand heading with clean, readable tokenized entry */}
            <h1
              className="font-sans font-bold tracking-tight text-3xl sm:text-5xl md:text-6xl uppercase leading-none text-zinc-100"
              data-testid="preloader-heading"
            >
              {words.map((word, wIdx) => (
                <span
                  key={wIdx}
                  className="inline-block whitespace-nowrap mr-[0.28em] last:mr-0"
                >
                  {Array.from(word).map((char, cIdx) => (
                    <motion.span
                      key={cIdx}
                      initial={
                        reducedMotion
                          ? { opacity: 1 }
                          : {
                              opacity: 0,
                              y: 12,
                            }
                      }
                      animate={{
                        opacity: 1,
                        y: 0,
                      }}
                      transition={{
                        duration: 0.45,
                        delay: reducedMotion ? 0 : 0.08 + (wIdx * 6 + cIdx) * 0.018,
                        ease: [0.215, 0.61, 0.355, 1],
                      }}
                      className="inline-block"
                    >
                      {char}
                    </motion.span>
                  ))}
                </span>
              ))}
            </h1>

            {/* Rotating taglines (subtle, readable crossfade without distracting blur) */}
            <div className="h-8 sm:h-10 mt-4 sm:mt-6 flex items-center justify-center overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.p
                  key={taglineIndex}
                  initial={
                    reducedMotion
                      ? { opacity: 1 }
                      : { opacity: 0, y: 8 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={
                    reducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: -8 }
                  }
                  transition={{
                    duration: 0.28,
                    ease: [0.23, 1, 0.32, 1],
                  }}
                  className="font-sans text-xs sm:text-sm md:text-base font-normal tracking-tight text-zinc-400 text-center"
                  data-testid="preloader-tagline"
                >
                  {currentTagline}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default WebPreload;
