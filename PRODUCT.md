# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Guests** (~50–300, many older): reach a personalised app from a QR code on a printed invitation. No login. Mobile-first.
- **The couple** (two admin accounts): run everything from `/admin`. They use it on a laptop for longer planning sessions (invitations, tables, schedule) and on a phone for quick checks (RSVPs, photo approvals) and on the wedding day itself, about equally.

## Product Purpose

A private wedding web app: each household gets a personalised invitation (RSVP, hotel nights, preferences), and on the wedding day guests share photos via table QR codes. The admin panel is where the couple manage invitations, tables, schedule, venues, FAQ, news, music, guestbook, photos, notifications, QR codes, exports and settings.

## Positioning

A single-wedding, self-hosted app made by the couple themselves: no accounts for guests, nothing third-party, everything personal to this one event.

## Operating Context

- Admin sections: dashboard, invitations (list, new, detail), tables, photos, export, notifications, plan, events, FAQ, settings, news, QR, guestbook, music, accommodation.
- Admin shell: shadcn/ui sidebar + header, light/dark/system theme switch stored in a cookie.

## Capabilities and Constraints

- Next.js 16, Tailwind v4, shadcn/ui; admin palette is CSS variables in `src/app/globals.css` scoped to `[data-admin-shell]`.
- UI copy is Polish (`src/content/pl.ts`); code is English.
- No third-party runtime requests; fonts only via `next/font`.

## Brand Commitments

- Guest pages use the "Dworek" palette (manor at dusk: forest green, cream, gold). The admin panel is an **independent work tool**: it does not need to echo the guest look.
- Admin palette: one primary colour, a green (user requirement).

## Accessibility & Inclusion

- WCAG AA contrast, tap targets ≥ 44px, readable sizes (older guests on guest pages; admin used on phones too).
