/**
 * Shared Framer Motion animation presets.
 * Import these in components for consistent, reusable motion.
 */

import { Variants, Transition } from 'framer-motion';

// ── Base transitions ──────────────────────────────────────────
export const easeOutExpo: Transition = {
  type: 'tween',
  ease: [0.19, 1, 0.22, 1],
  duration: 0.6,
};

export const springTransition: Transition = {
  type: 'spring',
  stiffness: 300,
  damping: 30,
};

// ── Fade up (scroll reveal) ───────────────────────────────────
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: easeOutExpo,
  },
};

// ── Stagger list container ────────────────────────────────────
export const staggerContainer: Variants = {
  hidden:  {},
  visible: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1,
    },
  },
};

// ── Stagger item (use inside staggerContainer) ────────────────
export const staggerItem: Variants = {
  hidden:  { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: easeOutExpo },
};

// ── Fade in ───────────────────────────────────────────────────
export const fadeIn: Variants = {
  hidden:  { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.4 } },
};

// ── Scale up ─────────────────────────────────────────────────
export const scaleUp: Variants = {
  hidden:  { opacity: 0, scale: 0.95 },
  visible: { opacity: 1, scale: 1, transition: easeOutExpo },
};

// ── Slide in from left ────────────────────────────────────────
export const slideInLeft: Variants = {
  hidden:  { opacity: 0, x: -32 },
  visible: { opacity: 1, x: 0, transition: easeOutExpo },
};

// ── Slide in from right ───────────────────────────────────────
export const slideInRight: Variants = {
  hidden:  { opacity: 0, x: 32 },
  visible: { opacity: 1, x: 0, transition: easeOutExpo },
};

// ── Page transition ───────────────────────────────────────────
export const pageVariants: Variants = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.19, 1, 0.22, 1] } },
  exit:    { opacity: 0, y: -8, transition: { duration: 0.25 } },
};

// ── Modal backdrop ────────────────────────────────────────────
export const backdropVariants: Variants = {
  hidden:  { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.2 } },
  exit:    { opacity: 0, transition: { duration: 0.2 } },
};

// ── Modal panel ───────────────────────────────────────────────
export const modalVariants: Variants = {
  hidden:  { opacity: 0, scale: 0.95, y: 16 },
  visible: { opacity: 1, scale: 1, y: 0, transition: springTransition },
  exit:    { opacity: 0, scale: 0.95, y: 16, transition: { duration: 0.2 } },
};

// ── Magnetic button (applied inline in component) ─────────────
export const magneticHover = {
  whileHover: { scale: 1.04 },
  whileTap:   { scale: 0.97 },
  transition: springTransition,
};
