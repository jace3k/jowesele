import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "cn";
import dworekHero from "@/assets/dworek-hero.webp";
import "./guest-page.css";

/**
 * Page frame shared by the guest info pages: a banner cut from the home
 * page's manor painting with the title and optional lead, then the content
 * on a meadow-tinted background (guest-page.css).
 */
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
    <div className="gp flex min-h-svh flex-col text-dwor-ink">
      <header className="gp-banner relative isolate flex flex-col justify-end overflow-hidden px-6 pt-20 pb-16 text-center text-white">
        <Image
          src={dworekHero}
          alt=""
          fill
          preload
          placeholder="blur"
          sizes="100vw"
          className="gp-photo -z-20 object-cover"
        />
        <div className="gp-shade absolute inset-0 -z-10" />
        <div className="gp-text-shadow gp-in mx-auto flex max-w-xl flex-col items-center">
          <h1 className="font-display text-[clamp(2.75rem,11vw,4.5rem)] leading-[1.02] font-semibold text-balance italic">
            {title}
          </h1>
          <span aria-hidden className="gp-ornament mt-4">
            <span className="size-1.5 rotate-45 bg-current" />
          </span>
          {lead && (
            <p className="mt-4 text-lg text-pretty text-white/95 sm:text-xl">
              {lead}
            </p>
          )}
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-4 pb-16">
        {children}
      </div>
    </div>
  );
}

/** Card surface matching the home page's venue cards. */
export const guestCard =
  "rounded-2xl border border-dwor-gold/50 bg-white/90 p-5 shadow-[0_6px_20px_-8px_rgb(29_59_49/0.18)]";

/** A page's only message (feature off, nothing yet): a quiet centred card. */
export function GuestNote({ children }: { children: ReactNode }) {
  return (
    <p
      className={cn(
        guestCard,
        "px-6 py-8 text-center text-lg text-pretty text-dwor-ink/85",
      )}
    >
      {children}
    </p>
  );
}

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
