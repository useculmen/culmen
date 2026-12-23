import type { MessageGroup } from "../translate.ts";

export const imageCropperMessages = {
  "imageCropper.selection": "Part to keep",
  "imageCropper.handle.nw": "Top left corner",
  "imageCropper.handle.n": "Top edge",
  "imageCropper.handle.ne": "Top right corner",
  "imageCropper.handle.e": "Right edge",
  "imageCropper.handle.se": "Bottom right corner",
  "imageCropper.handle.s": "Bottom edge",
  "imageCropper.handle.sw": "Bottom left corner",
  "imageCropper.handle.w": "Left edge",
  "imageCropper.zoom": "Zoom",
  "imageCropper.rotate": "Rotate",
  "imageCropper.flip": "Flip",
  "imageCropper.failed": "The image did not load",
} as const satisfies MessageGroup;
