import { EB_Garamond, Rye } from "next/font/google";

// Invitation-card faces, self-hosted by next/font at build time. Both have
// the full Polish glyph set (latin-ext).
export const invitationSerif = EB_Garamond({
  variable: "--font-inv-serif",
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

/** Western display face for the gold title and the date. */
export const invitationWestern = Rye({
  variable: "--font-inv-western",
  weight: "400",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});
