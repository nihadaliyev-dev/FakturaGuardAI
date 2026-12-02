"use client";

import React, { useEffect, useRef, useState } from "react";

interface CountUpAznProps {
  value: number;
  /** Milliseconds for the whole roll. Kept short: this is a readout settling,
   *  not an animation to watch. */
  durationMs?: number;
  className?: string;
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * A number that rolls into place, the way a mechanical readout settles.
 *
 * Used only for the verdict figure — the single number the whole audit exists to
 * produce. Rolling every number on the page would be noise; rolling this one
 * puts the eye on the money at the exact moment the decision lands.
 */
export default function CountUpAzn({
  value,
  durationMs = 650,
  className = "",
}: CountUpAznProps) {
  const [shown, setShown] = useState(value);
  const frameRef = useRef<number | null>(null);
  const fromRef = useRef(value);

  useEffect(() => {
    if (prefersReducedMotion() || durationMs <= 0) {
      setShown(value);
      return;
    }

    const from = fromRef.current;
    const delta = value - from;
    if (delta === 0) return;

    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      // Decelerating: fast off the mark, settles gently on the final digits.
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(from + delta * eased);
      if (t < 1) {
        frameRef.current = requestAnimationFrame(tick);
      } else {
        fromRef.current = value;
      }
    };

    frameRef.current = requestAnimationFrame(tick);
    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
      fromRef.current = value;
    };
  }, [value, durationMs]);

  return (
    <span className={className}>
      {shown.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}
    </span>
  );
}
