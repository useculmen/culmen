import type { MessageGroup } from "../translate.ts";

export const chartPictureMessages = {
  "chartPicture.save": "Save as picture",
  "chartPicture.png": "Save as PNG",
  "chartPicture.svg": "Save as SVG",
  "chartPicture.failed": "The picture could not be saved.",
} as const satisfies MessageGroup;
