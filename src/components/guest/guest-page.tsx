import type { ReactNode } from "react";
import { cn } from "cn";

/** Page frame shared by the guest info pages: title, optional lead, content. */
export function GuestPage({
  title,
  lead,
  children,
}: {
  title: string;
  lead?: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-8 px-4 pt-20 pb-12 text-dwor-ink sm:pt-16">
      <header className="space-y-2">
        <h1 className="font-display text-4xl font-semibold">{title}</h1>
        {lead && <p className="text-lg text-dwor-ink/80">{lead}</p>}
      </header>
      {children}
    </div>
  );
}

/** Card surface matching the home page's venue cards. */
export const guestCard =
  "rounded-2xl border border-dwor-gold/50 bg-white/90 p-5 shadow-sm";

/** Underlined text link with a full 44px tap target. */
export function GuestLink({
  href,
  external,
  className,
  children,
}: {
  href: string;
  external?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 text-base font-semibold text-dwor-moss underline underline-offset-4 hover:text-dwor-ink focus-visible:ring-2 focus-visible:ring-dwor-gold focus-visible:outline-none",
        className,
      )}
    >
      {children}
    </a>
  );
}
