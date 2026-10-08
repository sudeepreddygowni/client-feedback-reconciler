"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { usePathname } from "next/navigation";
import { RotateCcw, ArrowRight, Menu, X } from "lucide-react";

export interface NavSectionItem {
  id: string;
  label: string;
  href: string;
}

export const NAV_SECTIONS: NavSectionItem[] = [
  { id: "prologue", label: "Overview", href: "#prologue" },
  { id: "problem", label: "The Problem", href: "#problem" },
  { id: "philosophy", label: "The Insight", href: "#philosophy" },
  { id: "system", label: "The System", href: "#system" },
  { id: "workspace", label: "Workspace", href: "#workspace" },
];

export interface LiquidGlassNavbarProps {
  hasResults?: boolean;
  onReset?: () => void;
  onNavigate?: (sectionId: string) => void;
  showMobileMenuToggle?: boolean;
  className?: string;
}

export const LiquidGlassNavbar: React.FC<LiquidGlassNavbarProps> = ({
  hasResults = false,
  onReset,
  onNavigate,
  showMobileMenuToggle = false,
  className = "",
}) => {
  const [activeSection, setActiveSection] = useState<string>("prologue");
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  let rawPathname = "/";
  try {
    const current = usePathname();
    if (current) rawPathname = current;
  } catch {
    // fallback for SSR or non-router context
  }
  const isHomePage = rawPathname === "/";

  // Active section tracking via IntersectionObserver (only on home page)
  useEffect(() => {
    if (typeof window === "undefined" || !isHomePage) return;

    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    const observerCallback: IntersectionObserverCallback = (entries) => {
      const visibleEntries = entries.filter((e) => e.isIntersecting);
      if (visibleEntries.length > 0) {
        const best = visibleEntries.reduce((prev, curr) =>
          curr.intersectionRatio > prev.intersectionRatio ? curr : prev
        );
        if (best.target.id) {
          setActiveSection(best.target.id);
        }
      }
    };

    const observer = new IntersectionObserver(observerCallback, {
      root: null,
      rootMargin: "-15% 0px -55% 0px",
      threshold: [0.1, 0.3, 0.6],
    });

    NAV_SECTIONS.forEach((section) => {
      const el = document.getElementById(section.id);
      if (el) observer.observe(el);
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      observer.disconnect();
    };
  }, [isHomePage]);

  // Close mobile drawer on Escape key or outside click
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isMobileOpen) {
        setIsMobileOpen(false);
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setIsMobileOpen(false);
      }
    };

    if (isMobileOpen) {
      window.addEventListener("keydown", handleKeyDown);
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isMobileOpen]);

  const handleNavClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>, sectionId: string) => {
      e.preventDefault();
      setIsMobileOpen(false);

      if (onNavigate) {
        onNavigate(sectionId);
      } else {
        if (typeof window !== "undefined" && window.location.pathname !== "/") {
          window.location.href = `/#${sectionId}`;
          return;
        }
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: "smooth" });
          window.history.pushState(null, "", `#${sectionId}`);
        } else if (sectionId === "prologue") {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      }
      setActiveSection(sectionId);
    },
    [onNavigate]
  );

  const handleBrandClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      e.preventDefault();
      setIsMobileOpen(false);
      if (onNavigate) {
        onNavigate("prologue");
      } else {
        if (typeof window !== "undefined" && window.location.pathname !== "/") {
          window.location.href = "/";
          return;
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
        window.history.pushState(null, "", "#prologue");
      }
      setActiveSection("prologue");
    },
    [onNavigate]
  );

  const handleActionClick = () => {
    setIsMobileOpen(false);
    if (hasResults && onReset) {
      onReset();
    } else {
      if (onNavigate) {
        onNavigate("workspace");
      } else {
        if (typeof window !== "undefined" && window.location.pathname !== "/") {
          window.location.href = "/#workspace";
          return;
        }
        document.getElementById("workspace")?.scrollIntoView({ behavior: "smooth" });
      }
    }
  };

  return (
    <header
      ref={navRef}
      className={`sticky top-2.5 sm:top-4 z-30 w-full px-3 sm:px-4 md:px-6 xl:px-6 transition-all duration-300 pointer-events-none no-print ${className}`}
    >
      <div className="w-fit md:w-full max-w-[620px] md:max-w-[550px] lg:max-w-[780px] xl:max-w-[930px] mx-auto pointer-events-auto">
        {/* Outer Specular Rim Pill */}
        <div
          className="relative rounded-full transition-all duration-300"
          style={{
            background: isScrolled
              ? "linear-gradient(180deg, rgba(255, 255, 255, 0.20) 0%, rgba(200, 205, 215, 0.08) 22%, rgba(120, 125, 135, 0.02) 75%, rgba(255, 255, 255, 0.12) 100%)"
              : "linear-gradient(180deg, rgba(255, 255, 255, 0.16) 0%, rgba(200, 205, 215, 0.06) 22%, rgba(120, 125, 135, 0.02) 75%, rgba(255, 255, 255, 0.09) 100%)",
            padding: "2px",
            boxShadow: isScrolled
              ? "0 4px 6px -1px rgba(0, 0, 0, 0.3), 0 10px 24px -4px rgba(0, 0, 0, 0.5), 0 20px 48px -8px rgba(0, 0, 0, 0.7)"
              : "0 2px 4px 0 rgba(0, 0, 0, 0.2), 0 8px 18px -3px rgba(0, 0, 0, 0.38), 0 16px 36px -6px rgba(0, 0, 0, 0.55)",
          }}
        >
          {/* Inner Liquid Glass Container */}
          <nav
            aria-label="Main Navigation"
            className="flex items-center justify-between gap-1 sm:gap-2 lg:gap-3 rounded-full px-1.5 min-[375px]:px-2 sm:px-3 md:px-3 lg:px-5 py-1.5 sm:py-2"
            style={{
              background:
                "linear-gradient(180deg, rgba(18, 20, 26, 0.85) 0%, rgba(10, 11, 15, 0.93) 100%)",
              backdropFilter: "blur(18px) saturate(180%)",
              WebkitBackdropFilter: "blur(18px) saturate(180%)",
              boxShadow:
                "inset 0px 1px 1px 0px rgba(255, 255, 255, 0.22), inset 0px -1px 1.5px 0px rgba(0, 0, 0, 0.55)",
            }}
          >
            {/* Left: Brand Identity with Official Brand Mark */}
            <a
              href={isHomePage ? "#prologue" : "/"}
              onClick={handleBrandClick}
              className="flex items-center gap-1.5 sm:gap-2 group focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded-full py-0.5 sm:py-1 px-1 transition-opacity duration-150 shrink-0 min-h-[44px] sm:min-h-0"
              aria-label="Client Feedback Reconciler - return to overview"
            >
              {/* Official Brand Mark */}
              <div
                className="w-[18px] h-[18px] min-[375px]:w-5 min-[375px]:h-5 sm:w-6 sm:h-6 flex items-center justify-center shrink-0 rounded-md overflow-hidden bg-black/40 border border-white/[0.08]"
                aria-hidden="true"
              >
                <img
                  src="/brand/project-mark.png"
                  alt="Client Feedback Reconciler brand mark"
                  width={24}
                  height={24}
                  className="w-full h-full object-contain rounded-md transition-transform duration-300 group-hover:scale-105"
                />
              </div>

              {/* Brand Typography */}
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="font-sans font-semibold text-[9px] min-[375px]:text-[9.5px] min-[390px]:text-[10px] sm:text-xs tracking-tight text-zinc-100 uppercase whitespace-nowrap">
                  Client Feedback Reconciler
                </span>
                <span
                  className="hidden xl:inline-flex items-center text-[10px] font-mono tracking-wider px-1.5 py-0.5 rounded bg-white/[0.04] text-zinc-300 border border-white/[0.07]"
                  aria-label="Contest edition: YIIC 8.0"
                >
                  YIIC 8.0
                </span>
              </div>
            </a>

            {/* Center: Real Section Navigation Links (Tablet md+ and Desktop lg+) */}
            <div
              className="hidden md:flex items-center gap-0.5 xl:gap-1 bg-white/[0.02] border border-white/[0.05] rounded-full p-1 shrink-0"
              role="menubar"
            >
              {NAV_SECTIONS.map((section) => {
                const isActive = isHomePage && activeSection === section.id;
                const shortLabel =
                  section.id === "problem"
                    ? "Problem"
                    : section.id === "philosophy"
                    ? "Insight"
                    : section.id === "system"
                    ? "System"
                    : section.label;

                return (
                  <a
                    key={section.id}
                    href={isHomePage ? section.href : `/${section.href}`}
                    onClick={(e) => handleNavClick(e, section.id)}
                    role="menuitem"
                    aria-current={isActive ? "true" : undefined}
                    className={`relative px-1.5 md:px-1.5 lg:px-2.5 xl:px-3 py-1 text-[10px] md:text-[10.5px] lg:text-[11px] xl:text-xs font-medium font-sans whitespace-nowrap rounded-full transition-all duration-200 select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                      isActive
                        ? "text-zinc-100 font-semibold"
                        : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.05]"
                    }`}
                    style={
                      isActive
                        ? {
                            background: "rgba(255, 255, 255, 0.08)",
                            boxShadow:
                              "inset 0px 1px 0px 0px rgba(255, 255, 255, 0.32), 0px 2px 8px -2px rgba(0, 0, 0, 0.45), inset 0px -1px 0px 0px rgba(0, 0, 0, 0.3)",
                            border: "1px solid rgba(255, 255, 255, 0.10)",
                          }
                        : undefined
                    }
                  >
                    <span className="inline lg:hidden">{shortLabel}</span>
                    <span className="hidden lg:inline">{section.label}</span>
                  </a>
                );
              })}
            </div>

            {/* Right: Framer Glass CTA (No cramped badge) */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Framer Glass CTA Button */}
              <button
                type="button"
                onClick={handleActionClick}
                className={`relative overflow-hidden group items-center gap-1.5 px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-xs font-medium font-sans text-zinc-100 transition-all duration-200 cursor-pointer active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                  hasResults ? "hidden md:inline-flex" : "hidden sm:inline-flex"
                }`}
                style={{
                  background:
                    "linear-gradient(180deg, rgba(45, 48, 56, 0.95) 0%, rgba(14, 16, 20, 0.98) 100%)",
                  boxShadow:
                    "inset 0px 1px 0px 0px rgba(255, 255, 255, 0.32), inset 0px -1px 1px 0px rgba(0, 0, 0, 0.6), 0px 4px 12px -2px rgba(0, 0, 0, 0.5)",
                  border: "1px solid rgba(255, 255, 255, 0.12)",
                }}
                title={hasResults ? "Start a new analysis batch" : "Jump to reconciliation workspace"}
              >
                {/* Specular sheen beam sweep */}
                <div
                  className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-out pointer-events-none"
                  style={{
                    background:
                      "linear-gradient(90deg, rgba(255, 255, 255, 0) 0%, rgba(255, 255, 255, 0.22) 50%, rgba(255, 255, 255, 0) 100%)",
                    transform: "skewX(-20deg)",
                  }}
                  aria-hidden="true"
                />

                {hasResults ? (
                  <>
                    <RotateCcw className="w-3.5 h-3.5 text-emerald-400 transition-transform duration-300 group-hover:-rotate-90" aria-hidden="true" />
                    <span className="relative z-10 whitespace-nowrap text-[11px] sm:text-xs">
                      <span className="inline lg:hidden">New</span>
                      <span className="hidden lg:inline">New Analysis</span>
                    </span>
                  </>
                ) : (
                  <>
                    <span className="relative z-10 whitespace-nowrap">Reconcile</span>
                    <ArrowRight className="w-3.5 h-3.5 text-emerald-400 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                  </>
                )}
              </button>

              {/* Mobile Menu Hamburger / Close Toggle (only when showMobileMenuToggle is true) */}
              {showMobileMenuToggle && (
                <button
                  type="button"
                  onClick={() => setIsMobileOpen((prev) => !prev)}
                  className="md:hidden relative w-8 h-8 rounded-full flex items-center justify-center text-zinc-300 hover:text-zinc-100 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 cursor-pointer"
                  style={{
                    background: "rgba(255, 255, 255, 0.05)",
                    border: "1px solid rgba(255, 255, 255, 0.09)",
                  }}
                  aria-label={isMobileOpen ? "Close navigation menu" : "Open navigation menu"}
                  aria-expanded={isMobileOpen}
                >
                  {isMobileOpen ? (
                    <X className="w-4 h-4 text-zinc-200" aria-hidden="true" />
                  ) : (
                    <Menu className="w-4 h-4 text-zinc-300" aria-hidden="true" />
                  )}
                </button>
              )}
            </div>
          </nav>
        </div>

        {/* Mobile Dropdown Panel (Responsive Liquid Glass Card when standalone) */}
        {isMobileOpen && showMobileMenuToggle && (
          <div
            className="md:hidden mt-2 p-3 rounded-2xl transition-all duration-200 animate-in fade-in slide-in-from-top-2"
            style={{
              background:
                "linear-gradient(180deg, rgba(18, 20, 26, 0.94) 0%, rgba(10, 11, 15, 0.97) 100%)",
              backdropFilter: "blur(20px) saturate(180%)",
              WebkitBackdropFilter: "blur(20px) saturate(180%)",
              border: "1px solid rgba(255, 255, 255, 0.12)",
              boxShadow:
                "0 16px 36px -8px rgba(0, 0, 0, 0.7), inset 0 1px 1px rgba(255, 255, 255, 0.16)",
            }}
          >
            <div className="flex flex-col gap-1" role="menu">
              {NAV_SECTIONS.map((section) => {
                const isActive = isHomePage && activeSection === section.id;
                return (
                  <a
                    key={section.id}
                    href={isHomePage ? section.href : `/${section.href}`}
                    onClick={(e) => handleNavClick(e, section.id)}
                    role="menuitem"
                    aria-current={isActive ? "true" : undefined}
                    className={`flex items-center justify-between px-3 py-2 text-xs font-medium font-sans rounded-xl transition-colors ${
                      isActive
                        ? "text-zinc-100 bg-white/[0.08] font-semibold border border-white/[0.08]"
                        : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]"
                    }`}
                  >
                    <span>{section.label}</span>
                    {isActive && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                    )}
                  </a>
                );
              })}

              <div className="pt-2 mt-1 border-t border-white/[0.06] flex items-center justify-between px-1">
                <span className="text-[10px] font-mono text-zinc-400">YIIC 8.0</span>
                <a
                  href="/#workspace"
                  onClick={(e) => handleNavClick(e, "workspace")}
                  className="text-[10px] font-mono text-emerald-400 hover:underline"
                >
                  Workspace &rarr;
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default LiquidGlassNavbar;
