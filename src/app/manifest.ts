import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "LoopLens — AI Agent Run Forensics",
    short_name: "LoopLens",
    description:
      "Local-first AI agent execution trace analyzer and debugging platform.",
    start_url: "/",
    display: "standalone",
    background_color: "#FFFDF7",
    theme_color: "#FFDE00",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
