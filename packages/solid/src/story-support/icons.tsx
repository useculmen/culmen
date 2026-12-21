import iconSprite from "@culmen/icons/sprite.svg?url";
import type { JSX } from "@solidjs/web";
import { IconProvider } from "../icon/icon.tsx";

export const withIcons = (Story: () => JSX.Element) => (
  <IconProvider sprite={iconSprite}>{Story()}</IconProvider>
);
