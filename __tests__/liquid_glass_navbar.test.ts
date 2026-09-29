import { test, describe } from "node:test";
import assert from "node:assert";

// Mock CSS imports for Node environment
if (typeof require !== "undefined" && require.extensions) {
  require.extensions[".css"] = () => {};
}

import React from "react";
import ReactDOMServer from "react-dom/server";

const { LiquidGlassNavbar, NAV_SECTIONS } = require("../components/LiquidGlassNavbar");
const { Header } = require("../components/Header");

describe("Framer Liquid Glass Navbar Component Integration", () => {
  test("NAV_SECTIONS defines the 5 genuine landing page sections in exact order", () => {
    assert.strictEqual(NAV_SECTIONS.length, 5, "Must have exactly 5 navigation sections");
    assert.deepStrictEqual(
      NAV_SECTIONS.map((s: any) => s.id),
      ["prologue", "problem", "philosophy", "system", "workspace"],
      "Section IDs must match genuine landing page anchors"
    );
    assert.deepStrictEqual(
      NAV_SECTIONS.map((s: any) => s.label),
      ["Overview", "The Problem", "The Insight", "The System", "Workspace"],
      "Section labels must match editorial chapter titles"
    );
  });

  test("renders valid semantic <header> and <nav aria-label='Main Navigation'> landmarks", () => {
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(LiquidGlassNavbar, { hasResults: false })
    );

    assert.ok(html.startsWith("<header"), "Root element must be <header>");
    assert.ok(html.includes('aria-label="Main Navigation"'), "Must provide accessible navigation landmark label");
    assert.ok(html.includes('role="menubar"'), "Desktop navigation container must declare role='menubar'");
  });

  test("renders layered liquid glass geometry: outer specular rim and inner translucent pill", () => {
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(LiquidGlassNavbar, { hasResults: false })
    );

    // Outer rim specular gradient & shadow
    assert.ok(
      html.includes("linear-gradient(180deg, rgba(255, 255, 255, 0.16)"),
      "Outer pill must render specular gradient rim stroke"
    );
    assert.ok(
      html.includes("box-shadow:0 2px 4px 0 rgba(0, 0, 0, 0.2)"),
      "Outer pill must include ambient elevation shadow"
    );

    // Inner liquid glass body
    assert.ok(
      html.includes("backdrop-filter:blur(18px) saturate(180%)") ||
      html.includes("backdrop-filter:blur(18px)"),
      "Inner pill must apply backdrop-filter blur"
    );
    assert.ok(
      html.includes("inset 0px 1px 1px 0px rgba(255, 255, 255, 0.22)"),
      "Inner pill must apply specular top rim inset highlight"
    );
  });

  test("renders faceted brand gem mark, product title, and contest edition badge", () => {
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(LiquidGlassNavbar, { hasResults: false })
    );

    // Brand link
    assert.ok(
      html.includes('href="#prologue"'),
      "Brand link must point to prologue/top"
    );
    assert.ok(
      html.includes('aria-label="Client Feedback Reconciler - return to overview"'),
      "Brand link must include accessible return label"
    );

    // Faceted gem mark styling (45-degree diamond with specular gradient)
    assert.ok(
      html.includes("transform:rotate(45deg)"),
      "Framer gem mark must be rotated 45 degrees"
    );
    assert.ok(
      html.includes("linear-gradient(135deg, rgba(255, 255, 255, 0.95)"),
      "Framer gem mark must render specular facet gradient"
    );

    // Brand title & badge
    assert.ok(
      html.includes("CLIENT FEEDBACK RECONCILER") || html.includes("Client Feedback Reconciler"),
      "Brand must display product title"
    );
    assert.ok(
      html.includes("YIIC 8.0"),
      "Brand must display contest edition badge"
    );
  });

  test("renders all genuine section links with proper anchors", () => {
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(LiquidGlassNavbar, { hasResults: false })
    );

    assert.ok(html.includes('href="#prologue"'), "Must contain link to #prologue");
    assert.ok(html.includes('href="#problem"'), "Must contain link to #problem");
    assert.ok(html.includes('href="#philosophy"'), "Must contain link to #philosophy");
    assert.ok(html.includes('href="#system"'), "Must contain link to #system");
    assert.ok(html.includes('href="#workspace"'), "Must contain link to #workspace");

    assert.ok(html.includes(">Overview<"), "Must render 'Overview' text");
    assert.ok(html.includes(">The Problem<"), "Must render 'The Problem' text");
    assert.ok(html.includes(">The Insight<"), "Must render 'The Insight' text");
    assert.ok(html.includes(">The System<"), "Must render 'The System' text");
    assert.ok(html.includes(">Workspace<"), "Must render 'Workspace' text");
  });

  test("renders supervisory HUMAN-IN-THE-LOOP status badge with mint accent dot", () => {
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(LiquidGlassNavbar, { hasResults: false })
    );

    assert.ok(
      html.includes("HUMAN-IN-THE-LOOP"),
      "Must display supervisory guard indicator"
    );
    assert.ok(
      html.includes("bg-emerald-400"),
      "Must display mint green status indicator dot"
    );
  });

  test("renders Framer Glass CTA button responding to hasResults state", () => {
    // When hasResults is false
    const htmlIdle = ReactDOMServer.renderToStaticMarkup(
      React.createElement(LiquidGlassNavbar, { hasResults: false })
    );
    assert.ok(
      htmlIdle.includes("Reconcile"),
      "Idle state CTA must prompt to Reconcile"
    );
    assert.ok(
      htmlIdle.includes("title=\"Jump to reconciliation workspace\""),
      "Idle CTA must describe jump to workspace"
    );

    // When hasResults is true
    const htmlResults = ReactDOMServer.renderToStaticMarkup(
      React.createElement(LiquidGlassNavbar, { hasResults: true })
    );
    assert.ok(
      htmlResults.includes("New Analysis"),
      "Results state CTA must provide 'New Analysis'"
    );
    assert.ok(
      htmlResults.includes("title=\"Start a new analysis batch\""),
      "Results CTA must describe reset action"
    );
  });

  test("Header component integrates LiquidGlassNavbar seamlessly", () => {
    const htmlHeader = ReactDOMServer.renderToStaticMarkup(
      React.createElement(Header, { hasResults: false, onReset: () => {} })
    );

    assert.ok(htmlHeader.startsWith("<header"), "Header must render semantic <header>");
    assert.ok(htmlHeader.includes('aria-label="Main Navigation"'), "Header must include Main Navigation");
    assert.ok(htmlHeader.includes("Client Feedback Reconciler"), "Header must include product name");
    assert.ok(htmlHeader.includes("Reconcile"), "Header must render Glass CTA");
  });

  test("avoids duplicate competing menu toggles with StaggeredMenu by default, but supports standalone toggle when enabled", () => {
    // Default: does not render competing hamburger button
    const htmlDefault = ReactDOMServer.renderToStaticMarkup(
      React.createElement(LiquidGlassNavbar, { hasResults: false })
    );
    assert.ok(
      !htmlDefault.includes('aria-label="Open navigation menu"'),
      "By default, does not render competing mobile hamburger toggle when StaggeredMenu is active"
    );

    // When showMobileMenuToggle is true: renders mobile toggle
    const htmlWithToggle = ReactDOMServer.renderToStaticMarkup(
      React.createElement(LiquidGlassNavbar, { hasResults: false, showMobileMenuToggle: true })
    );
    assert.ok(
      htmlWithToggle.includes('aria-label="Open navigation menu"'),
      "When showMobileMenuToggle is true, renders accessible mobile toggle"
    );
  });
});
