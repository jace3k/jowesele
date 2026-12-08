"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { pl } from "@/content/pl";
import { type GuestHref, guestLinks } from "./guest-links";
import "./site-menu.css";

/** Id of the guest layout's <main>, made inert while the menu is open. */
export const MAIN_ID = "tresc";

/** The circle reveal in site-menu.css (0.75s): the panel then covers the page. */
const REVEAL_MS = 750;
/** Longest link entrance in site-menu.css: 0.2s + 12 × 0.045s delay + 0.8s. */
const SETTLE_MS = 1600;

/** Floating menu button with a full-screen animated menu (no navbar). */
export function SiteMenu({ visible }: { visible: readonly GuestHref[] }) {
  const links = guestLinks.filter(([href]) => visible.includes(href));
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const root = document.documentElement;
    const main = document.getElementById(MAIN_ID);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Lock page scroll only once the panel covers the page, so the page
    // scrollbar doesn't vanish next to the growing circle. The panel reserves
    // the scrollbar's width (--sm-sbw) so nothing shifts when it goes.
    const lock = setTimeout(
      () => {
        root.style.setProperty(
          "--sm-sbw",
          `${window.innerWidth - root.clientWidth}px`,
        );
        root.style.overflow = "hidden";
        panel?.setAttribute("data-locked", "");
      },
      reduced ? 0 : REVEAL_MS,
    );
    // The panel only scrolls once the links have finished rising in: while
    // they start translated down they would overflow and flash a scrollbar.
    const settle = setTimeout(
      () => panel?.setAttribute("data-settled", ""),
      reduced ? 0 : SETTLE_MS,
    );
    main?.setAttribute("inert", "");
    panelRef.current
      ?.querySelector<HTMLElement>("a")
      ?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(lock);
      clearTimeout(settle);
      panel?.removeAttribute("data-locked");
      panel?.removeAttribute("data-settled");
      root.style.overflow = "";
      root.style.removeProperty("--sm-sbw");
      main?.removeAttribute("inert");
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls="menu-gosci"
        aria-label={open ? pl.nav.menuClose : pl.nav.menuOpen}
        onClick={() => setOpen((v) => !v)}
        className="fixed top-4 right-[calc(1rem+var(--sm-sbw,0px))] z-50 grid size-12 place-items-center rounded-full border border-dwor-gold/40 bg-dwor-night/70 text-dwor-cream shadow-[0_6px_20px_rgb(3_16_13/0.35)] backdrop-blur-md transition-colors hover:border-dwor-gold/80 focus-visible:ring-2 focus-visible:ring-dwor-gold focus-visible:ring-offset-2 focus-visible:ring-offset-dwor-night focus-visible:outline-none"
      >
        <span aria-hidden="true" className="flex w-5.5 flex-col gap-[4.5px]">
          <span className="sm-bar block h-[1.5px] rounded-full bg-current" />
          <span className="sm-bar block h-[1.5px] w-3.5 self-end rounded-full bg-current" />
          <span className="sm-bar block h-[1.5px] rounded-full bg-current" />
        </span>
      </button>

      <div
        ref={panelRef}
        id="menu-gosci"
        role="dialog"
        aria-modal="true"
        aria-label={pl.nav.menuLabel}
        data-open={open}
        inert={!open}
        className="sm-panel fixed inset-0 z-40 overflow-y-hidden text-dwor-cream"
      >
        <nav className="mx-auto flex min-h-full max-w-3xl flex-col justify-center px-8 py-24">
          <ul className="grid gap-x-12 gap-y-1 sm:grid-cols-2">
            {links.map(([href, label], i) => {
              const current =
                href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <li
                  key={href}
                  className="sm-item"
                  style={{ "--i": i } as CSSProperties}
                >
                  <Link
                    href={href}
                    onClick={close}
                    aria-current={current ? "page" : undefined}
                    className="sm-link inline-flex min-h-12 items-center py-1 font-display text-[clamp(1.75rem,6vw,2.25rem)] leading-tight italic hover:text-dwor-gold-soft focus-visible:text-dwor-gold-soft focus-visible:outline-none aria-[current=page]:text-dwor-gold"
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <p
            className="sm-item mt-10 border-t border-dwor-cream/15 pt-6"
            style={{ "--i": links.length } as CSSProperties}
          >
            <Link
              href="/prywatnosc"
              onClick={close}
              className="inline-flex min-h-11 items-center text-sm text-dwor-cream/70 underline-offset-4 hover:text-dwor-cream hover:underline"
            >
              {pl.nav.privacy}
            </Link>
          </p>
        </nav>
      </div>
    </>
  );
}
