"use client";

import React from "react";
import Link from "next/link";

const ACTIONS = [
  {
    eyebrow: "Review",
    title: "Review contradictory instructions",
    description: "See both statements side by side.",
    href: "/workspace?tab=conflicts",
  },
  {
    eyebrow: "Inspect",
    title: "Inspect source evidence",
    description: "Open the exact client message behind any finding.",
    href: "/workspace?tab=requirements",
  },
  {
    eyebrow: "Ask",
    title: "Ask the client",
    description: "Copy a neutral clarification question.",
    href: "/workspace?tab=conflicts",
  },
  {
    eyebrow: "Export",
    title: "Export the revision brief",
    description: "Markdown or a client email draft.",
    href: "/workspace?tab=brief",
  },
];

export const HumanReviewGrid: React.FC = () => {
  return (
    <section className="sec band">
      <div className="wrap">
        <div className="hd">
          <h2 className="reconciler-h2">Then a human decides.</h2>
          <p>Every finding is a prompt for review, never a verdict.</p>
        </div>

        <div className="acts">
          {ACTIONS.map((item) => (
            <Link key={item.eyebrow} href={item.href}>
              <span className="n">{item.eyebrow}</span>
              <div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};
