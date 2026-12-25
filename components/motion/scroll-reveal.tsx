"use client";

import { motion, useInView, useReducedMotion } from "motion/react";
import { useRef, type ReactNode } from "react";

type ScrollRevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
};

export function ScrollReveal({
  children,
  className = "",
  delay = 0,
}: ScrollRevealProps) {
  const elementRef = useRef<HTMLDivElement>(null);
  const inView = useInView(elementRef, {
    once: true,
    amount: 0.12,
    margin: "0px 0px -32px 0px",
  });
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      animate={
        reduceMotion || inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }
      }
      ref={elementRef}
      initial={reduceMotion ? false : { opacity: 0, y: 14 }}
      transition={
        reduceMotion
          ? { duration: 0 }
          : { duration: 0.52, delay: delay / 1000, ease: [0.2, 0.7, 0.2, 1] }
      }
      className={className}
    >
      {children}
    </motion.div>
  );
}
