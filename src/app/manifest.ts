import type { MetadataRoute } from "next";
import { pl } from "@/content/pl";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: pl.meta.appName,
    short_name: pl.meta.appShortName,
    description: pl.meta.description,
    lang: "pl",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#faf7f2",
    theme_color: "#faf7f2",
    // TODO(pwa): add real icon files to public/icons/ (192, 512, maskable 512).
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
