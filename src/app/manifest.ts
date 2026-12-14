import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kuliah Hub — Executive Academic Flight Deck",
    short_name: "Kuliah Hub",
    description: "Personal Academic Trajectory, Telemetry & Portfolio Control System",
    start_url: "/",
    scope: "/",
    id: "/",
    display: "standalone",
    background_color: "#070B14",
    theme_color: "#0B1120",
    icons: [
      {
        src: "/icon-192.png?v=4",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-maskable-192.png?v=4",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon-512.png?v=4",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-maskable-512.png?v=4",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/apple-icon.png?v=4",
        sizes: "180x180",
        type: "image/png",
      },
      {
        src: "/icon.svg?v=4",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
