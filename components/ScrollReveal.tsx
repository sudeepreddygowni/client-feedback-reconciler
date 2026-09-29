import React from 'react';
import ScrollRevealComponent from './reactbits/ScrollReveal';

export interface ScrollRevealProps {
  children: React.ReactNode;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  enableBlur?: boolean;
  baseOpacity?: number;
  baseRotation?: number;
  blurStrength?: number;
  containerClassName?: string;
  textClassName?: string;
  rotationStart?: string;
  rotationEnd?: string;
  wordAnimationStart?: string;
  wordAnimationEnd?: string;
  as?: React.ElementType;
  textAs?: React.ElementType;
}

export const ScrollReveal = ScrollRevealComponent as React.FC<ScrollRevealProps>;
export default ScrollReveal;
