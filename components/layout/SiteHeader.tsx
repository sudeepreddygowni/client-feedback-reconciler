"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "@/lib/themeContext";

export const SiteHeader: React.FC = () => {
  const pathname = usePathname();
  const { resolvedTheme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const isCurrent = (href: string) => {
    if (href === "/how-it-works" && (pathname === "/how-it-works" || pathname === "/how")) return true;
    return pathname === href;
  };

  const isDark = mounted ? resolvedTheme === "dark" : false;

  return (
    <header className="site-header no-print">
      <div className="wrap">
        <nav className="site-nav" aria-label="Primary">
          <Link className="logo" href="/">
            <img
              src="/brand/reconciler-logo.png"
              alt=""
              width={39}
              height={30}
            />
            <span>Reconciler</span>
          </Link>

          <div className="nl">
            <Link
              href="/how-it-works"
              aria-current={isCurrent("/how-it-works") ? "page" : undefined}
            >
              How it works
            </Link>
            <Link
              href="/workspace"
              aria-current={isCurrent("/workspace") ? "page" : undefined}
            >
              Workspace
            </Link>
            <Link
              href="/brief"
              aria-current={isCurrent("/brief") ? "page" : undefined}
            >
              Project brief
            </Link>
            <Link
              href="/faq"
              aria-current={isCurrent("/faq") ? "page" : undefined}
            >
              FAQ
            </Link>
          </div>

          <button
            type="button"
            className="ib"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
          >
            {isDark ? (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z" />
              </svg>
            )}
          </button>

          <Link className="btn nav-cta" href="/workspace">
            Open workspace
          </Link>

          <button
            type="button"
            className="ib mb-btn"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {menuOpen ? (
                <path d="M6 6l12 12M18 6L6 18" />
              ) : (
                <path d="M4 8h16M4 16h16" />
              )}
            </svg>
          </button>
        </nav>
      </div>

      <div id="mobile-nav-drawer" className={`mm-drawer${menuOpen ? " o" : ""}`}>
        <Link href="/how-it-works" onClick={() => setMenuOpen(false)}>
          How it works
        </Link>
        <Link href="/workspace" onClick={() => setMenuOpen(false)}>
          Workspace
        </Link>
        <Link href="/brief" onClick={() => setMenuOpen(false)}>
          Project brief
        </Link>
        <Link href="/why" onClick={() => setMenuOpen(false)}>
          Why it exists
        </Link>
        <Link href="/faq" onClick={() => setMenuOpen(false)}>
          FAQ
        </Link>
        <Link href="/limitations" onClick={() => setMenuOpen(false)}>
          Limitations
        </Link>
      </div>
    </header>
  );
};
