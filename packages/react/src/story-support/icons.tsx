import iconSprite from "@culmen/icons/sprite.svg?url";
import type { ComponentType } from "react";
import { IconProvider } from "../icon/icon.tsx";

export const withIcons = (Story: ComponentType) => (
  <IconProvider sprite={iconSprite}>
    <Story />
  </IconProvider>
);
