import type { MessageGroup } from "../translate.ts";

export const colorPickerMessages = {
  "colorPicker.open": "Pick a color",
  "colorPicker.area": "Saturation and brightness",
  "colorPicker.hue": "Hue",
  "colorPicker.alpha": "Opacity",
  "colorPicker.screen": "Pick from the screen",
  "colorPicker.presets": "Presets",
} as const satisfies MessageGroup;
