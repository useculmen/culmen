import type { MessageGroup } from "../translate.ts";

export const mediaViewerMessages = {
  "mediaViewer.previous": "Previous",
  "mediaViewer.next": "Next",
  "mediaViewer.position": "{at} of {count}",
  "mediaViewer.zoomIn": "Zoom in",
  "mediaViewer.zoomOut": "Zoom out",
  "mediaViewer.stage": "{name}, zoomed in",
  "mediaViewer.failed": "{name} does not load",
} as const satisfies MessageGroup;
