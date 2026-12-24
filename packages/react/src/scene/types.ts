import type { SceneDrawing } from "@culmen/icons/scenes";
import type { ComponentPropsWithRef } from "react";

export interface SceneProps extends Omit<
  ComponentPropsWithRef<"svg">,
  "children" | "role" | "aria-label" | "aria-labelledby" | "aria-hidden" | "viewBox"
> {
  scene: SceneDrawing;
}
