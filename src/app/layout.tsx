import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Geist } from "next/font/google";
import { connection } from "next/server";
import { pl } from "@/content/pl";
import "./globals.css";

// next/font downloads at build time and self-hosts: no runtime requests to Google.
const sans = Geist({
  variable: "--font-sans",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

// Display face for the couple's names and headings; full Polish glyph set.
const display = Cormorant_Garamond({
  variable: "--font-cormorant",
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: pl.meta.appName, template: `%s · ${pl.meta.appName}` },
  description: pl.meta.description,
  applicationName: pl.meta.appName,
  robots: { index: false, follow: false },
  // favicon.ico is picked up from src/app; both are made by pnpm icons:generate.
  icons: { apple: "/icons/apple-touch-icon.png" },
  appleWebApp: {
    capable: true,
    title: pl.meta.appShortName,
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#faf7f2",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Every page is rendered per request: the CSP nonce from proxy.ts can only be
  // injected during dynamic rendering (static HTML would have its scripts blocked).
  await connection();
  return (
    <html
      lang="pl"
      className={`${sans.variable} ${display.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col text-base sm:text-lg">
        {children}
      </body>
    </html>
  );
}
