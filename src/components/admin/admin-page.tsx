import { Construction } from "lucide-react";
import type { ReactNode } from "react";
import { Frame, FramePanel } from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { pl } from "@/content/pl";

/**
 * Standard admin page frame: one h1 with an optional description and an
 * actions slot (primary buttons go right on desktop, below the title on mobile).
 */
export function AdminPage({
  title,
  description,
  actions,
  back,
  children,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  /** Rendered above the title (e.g. a back link). */
  back?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="flex min-h-full flex-col">
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
        {back && <div className="-mb-2 flex">{back}</div>}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 space-y-1">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-balance md:text-4xl">
              {title}
            </h1>
            {description && (
              <p className="max-w-prose text-muted-foreground">{description}</p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {actions}
            {/* Pages portal their form actions (e.g. save) into this slot. */}
            <div id="admin-page-actions" className="contents" />
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Empty state for admin sections that are laid out but not implemented yet. */
export function AdminPlaceholder({
  title,
  todo,
}: {
  title: string;
  todo: string;
}) {
  return (
    <AdminPage title={title}>
      <Frame spacing="lg" dense>
        <FramePanel className="flex flex-col items-center gap-3 py-16 text-center">
          <IconTile variant="soft" size="lg" className="text-primary">
            <Construction aria-hidden />
          </IconTile>
          <p className="text-lg font-medium">{pl.admin.placeholderTitle}</p>
          <p className="max-w-sm text-muted-foreground">
            {pl.admin.placeholderBody}
          </p>
          {process.env.NODE_ENV !== "production" && (
            <p className="mt-2 max-w-xl rounded-md border border-dashed p-3 text-left font-mono text-sm text-muted-foreground">
              TODO: {todo}
            </p>
          )}
        </FramePanel>
      </Frame>
    </AdminPage>
  );
}
