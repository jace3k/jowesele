import { cn } from "cn";
import type { ReactNode } from "react";

/** A dashboard card: heading bar (title, optional summary and action) and body. */
export function DashboardSection({
  id,
  title,
  summary,
  action,
  className,
  children,
}: {
  id?: string;
  title: string;
  summary?: ReactNode;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={cn(
        "scroll-mt-20 rounded-xl border bg-card shadow-xs",
        className,
      )}
    >
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b px-4 py-3 md:px-5">
        <div className="min-w-0">
          <h2 id={headingId} className="text-base font-semibold">
            {title}
          </h2>
          {summary && (
            <p className="text-sm text-muted-foreground">{summary}</p>
          )}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

/** Muted one-line empty state inside a section. */
export function DashboardEmpty({ children }: { children: ReactNode }) {
  return <p className="px-4 py-6 text-muted-foreground md:px-5">{children}</p>;
}
