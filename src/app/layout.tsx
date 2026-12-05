import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { pl } from "@/content/pl";
import "./globals.css";

// next/font downloads at build time and self-hosts: no runtime requests to Google.
const sans = Geist({
  variable: "--font-sans",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: pl.meta.appName, template: `%s · ${pl.meta.appName}` },
  description: pl.meta.description,
  applicationName: pl.meta.appName,
  robots: { index: false, follow: false },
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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pl" className={`${sans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col text-base sm:text-lg">
        {children}
      </body>
    </html>
  );
}
