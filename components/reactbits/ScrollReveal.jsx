'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './ScrollReveal.css';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

function splitNode(node, keyPrefix = 'sr') {
  if (typeof node === 'string') {
    return node.split(/(\s+)/).map((part, i) => {
      if (!part) return null;
      if (/^\s+$/.test(part)) return part;
      return (
        <span className="scroll-reveal-word" key={`${keyPrefix}-${i}`}>
          {part}
        </span>
      );
    });
  }

  if (typeof node === 'number') {
    return (
      <span className="scroll-reveal-word" key={keyPrefix}>
        {node}
      </span>
    );
  }

  if (Array.isArray(node)) {
    return node.map((child, i) => splitNode(child, `${keyPrefix}-${i}`));
  }

  if (React.isValidElement(node)) {
    if (node.type === 'br') return node;
    const children = React.Children.toArray(node.props.children);
    if (children.length === 0) return node;
    return React.cloneElement(node, {
      ...node.props,
      key: node.key || keyPrefix,
      children: children.map((child, i) => splitNode(child, `${keyPrefix}-${i}`)),
    });
  }

  return node;
}

export default function ScrollReveal({
  children,
  scrollContainerRef,
  enableBlur = true,
  baseOpacity = 0.1,
  baseRotation = 3,
  blurStrength = 4,
  containerClassName = '',
  textClassName = '',
  rotationStart = 'top 90%',
  rotationEnd = 'bottom 50%',
  wordAnimationStart = 'top 85%',
  wordAnimationEnd = 'bottom 50%',
  as: Component = 'h2',
  textAs: TextComponent = 'span',
}) {
  const containerRef = useRef(null);

  const splitText = useMemo(() => splitNode(children), [children]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof window === 'undefined') return;

    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      return;
    }

    const scroller =
      scrollContainerRef && scrollContainerRef.current
        ? scrollContainerRef.current
        : window;

    const ctx = gsap.context(() => {
      if (baseRotation !== 0) {
        gsap.fromTo(
          el,
          { transformOrigin: '0% 50%', rotate: baseRotation },
          {
            ease: 'none',
            rotate: 0,
            scrollTrigger: {
              trigger: el,
              scroller,
              start: rotationStart,
              end: rotationEnd,
              scrub: true,
            },
          }
        );
      }

      const wordElements = el.querySelectorAll('.scroll-reveal-word');
      if (wordElements.length > 0) {
        gsap.fromTo(
          wordElements,
          {
            opacity: baseOpacity,
            willChange: 'opacity, filter',
            ...(enableBlur ? { filter: `blur(${blurStrength}px)` } : {}),
          },
          {
            ease: 'none',
            opacity: 1,
            ...(enableBlur ? { filter: 'blur(0px)' } : {}),
            stagger: 0.05,
            scrollTrigger: {
              trigger: el,
              scroller,
              start: wordAnimationStart,
              end: wordAnimationEnd,
              scrub: true,
            },
          }
        );
      }

      // Refresh measurements after initial render
      ScrollTrigger.refresh();
    }, containerRef);

    const handleRefresh = () => {
      ScrollTrigger.refresh();
    };

    window.addEventListener('resize', handleRefresh);
    window.addEventListener('load', handleRefresh);

    return () => {
      window.removeEventListener('resize', handleRefresh);
      window.removeEventListener('load', handleRefresh);
      ctx.revert();
    };
  }, [
    scrollContainerRef,
    enableBlur,
    baseOpacity,
    baseRotation,
    blurStrength,
    rotationStart,
    rotationEnd,
    wordAnimationStart,
    wordAnimationEnd,
  ]);

  const containerClasses = `scroll-reveal ${containerClassName}`.trim();
  const textClasses = `scroll-reveal-text ${textClassName}`.trim();

  return (
    <Component ref={containerRef} className={containerClasses}>
      <TextComponent className={textClasses}>{splitText}</TextComponent>
    </Component>
  );
}
