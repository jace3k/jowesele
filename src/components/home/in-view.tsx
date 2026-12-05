"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Marks its wrapper `data-armed` once JS runs (CSS then holds the animated
 * parts in their start state) and `data-inview` when it scrolls into view
 * (CSS transitions them to the final state). Without JS nothing is armed, so
 * the final state simply shows.
 */
export function InView({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.dataset.armed = "";
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        el.dataset.inview = "";
        io.disconnect();
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
