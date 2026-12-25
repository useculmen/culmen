import type { MessageGroup } from "../translate.ts";

export const chartZoomMessages = {
  "chartZoom.zoomIn": "Zoom in",
  "chartZoom.zoomOut": "Zoom out",
  "chartZoom.earlier": "Earlier",
  "chartZoom.later": "Later",
  "chartZoom.reset": "Reset",
  "chartZoom.resetZoom": "Reset zoom",
  "chartZoom.shown": "{shown} of {count}",
  "chartZoom.part": "{from} to {to}",
  "chartZoom.whole": "All {count} shown",
} as const satisfies MessageGroup;
