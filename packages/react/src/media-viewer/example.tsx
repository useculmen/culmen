"use client";

import "@culmen/css/media-viewer.css";
import type { MediaItem } from "@culmen/core";
import { MediaViewer } from "./media-viewer.tsx";

const items: MediaItem[] = [
  { id: "chart", name: "uploads.png", alt: "Uploads rise after the launch.", src: "/uploads.png" },
  { id: "poster", name: "poster.png", alt: "A sun over three hills.", src: "/poster.png" },
];

export function Example() {
  return <MediaViewer aria-label="Pictures for the launch" items={items} />;
}
