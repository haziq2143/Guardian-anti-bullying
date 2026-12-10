"use client";

import React, { useEffect, useState, ViewTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { usePreferences } from "./PreferencesProvider";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Page-level route transition. Navigation happens inside a React Transition,
 * so the native View Transition API animates the outgoing and incoming page
 * snapshots. Browsers without support fall back to the CSS entrance class
 * unless they support view transitions.
 */
export function PageTransition({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      <div className={`g-page-enter ${className}`}>{children}</div>
    </ViewTransition>
  );
}

export function StaggerGrid({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.05,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 10 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.24, ease: EASE },
        },
      }}
      whileHover={{ y: -2, transition: { duration: 0.16, ease: EASE } }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function PressableButton({
  children,
  className = "",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.1 }}
      className={className}
      {...(rest as Record<string, unknown>)}
    >
      {children}
    </motion.button>
  );
}

export function AnimatedNumber({ value }: { value: number }) {
  const { reducedMotion } = usePreferences();
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (reducedMotion || value === 0) {
      setDisplay(value);
      return;
    }

    let frame = 0;
    const duration = 420;
    const start = performance.now();

    const step = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * value));
      if (progress < 1) {
        frame = requestAnimationFrame(step);
      }
    };

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, reducedMotion]);

  return <span>{display}</span>;
}

export function ExpandableSection({
  open,
  children,
}: {
  open: boolean;
  children: React.ReactNode;
}) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.22, ease: EASE }}
          className="overflow-hidden"
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
