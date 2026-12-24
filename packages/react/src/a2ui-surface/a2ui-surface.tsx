"use client";

import { a2uiCatalogs } from "./basic-catalog.ts";
import { Surface } from "./surface.tsx";
import type { A2uiSurfaceProps } from "./types.ts";

export function A2uiSurface({ catalogs = a2uiCatalogs, ...rest }: A2uiSurfaceProps) {
  return <Surface {...rest} catalogs={catalogs} />;
}
