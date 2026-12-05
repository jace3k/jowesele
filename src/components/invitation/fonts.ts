import { EB_Garamond, Pinyon_Script } from "next/font/google";

// Invitation-card faces, self-hosted by next/font at build time. Both have
// the full Polish glyph set (latin-ext).
export const invitationSerif = EB_Garamond({
  variable: "--font-inv-serif",
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

export const invitationScript = Pinyon_Script({
  variable: "--font-inv-script",
  weight: "400",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});
