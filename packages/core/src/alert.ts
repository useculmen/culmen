import { errorIcon, infoIcon, successIcon, warningIcon, type IconDrawing } from "@culmen/icons";
export const alertIcons = {
  neutral: infoIcon,
  accent: infoIcon,
  success: successIcon,
  warning: warningIcon,
  danger: errorIcon,
} as const satisfies Record<string, IconDrawing>;
