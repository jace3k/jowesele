import type { ReactNode } from "react";

/**
 * Smoothly expands/collapses its content (grid-rows 0fr ↔ 1fr, see
 * invitation.css). Hidden content is inert, so it can't be focused.
 */
export function Reveal({
  show,
  id,
  className,
  children,
}: {
  show: boolean;
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      id={id}
      className={`inv-reveal ${className ?? ""}`}
      data-show={show || undefined}
      inert={!show}
    >
      <div className="inv-reveal-in">{children}</div>
    </div>
  );
}
