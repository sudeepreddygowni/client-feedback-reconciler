import React from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";

export interface InformationalPageLayoutProps {
  category: string;
  title: string;
  subtitle: string;
  readTime?: string;
  children: React.ReactNode;
}

export const InformationalPageLayout: React.FC<InformationalPageLayoutProps> = ({
  category,
  title,
  subtitle,
  readTime = "4 min read",
  children,
}) => {
  return (
    <div className="reconciler-shell min-h-screen flex flex-col">
      <SiteHeader />

      <main className="flex-1">
        <div className="wrap pgv">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 16,
              flexWrap: "wrap",
              marginBottom: 24,
            }}
          >
            <Link
              href="/workspace"
              className="mono mut"
              style={{ textDecoration: "none" }}
            >
              &larr; Open workspace
            </Link>
            <span className="mono mut">
              {category} &middot; {readTime}
            </span>
          </div>

          <h1>{title}</h1>
          <p
            style={{
              fontSize: "clamp(18px, 1.8vw, 22px)",
              color: "var(--ink)",
              marginBottom: 40,
              paddingBottom: 24,
              borderBottom: "1px solid var(--line)",
            }}
          >
            {subtitle}
          </p>

          <article style={{ display: "grid", gap: 36 }}>{children}</article>

          <div
            style={{
              marginTop: 56,
              padding: 28,
              border: "1px solid var(--ink)",
              background: "var(--soft)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 20,
              flexWrap: "wrap",
            }}
          >
            <div>
              <span className="mono mut" style={{ display: "block", marginBottom: 6 }}>
                Test in the reconciler
              </span>
              <h3 className="reconciler-h3">
                Ready to resolve contradictory client feedback?
              </h3>
            </div>
            <Link className="btn" href="/workspace">
              Open workspace
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
};

export default InformationalPageLayout;
