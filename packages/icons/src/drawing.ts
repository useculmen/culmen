import type { IconName } from "./names.ts";

export interface IconPath {
  d: string;
  fill?: string | undefined;
  "fill-rule"?: "evenodd" | undefined;
  stroke?: string | undefined;
  "stroke-width"?: string | undefined;
  pathLength?: string | undefined;
  style?: string | undefined;
}

export interface IconDrawing {
  name: IconName;
  style?: string;
  paths: readonly IconPath[];
}

export type IconSource = IconName | IconDrawing;
