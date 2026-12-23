import type { Motion } from "./motion.ts";
import type { IconName } from "./names.ts";

export interface IconShape {
  body?: string[];
  ring?: string[];
  line?: string;
  detail?: string;
  spots?: string[];
  peak?: string;
  peakWidth?: number;
  motion: Motion;
  origin?: [number, number];
  moves?: "all";
}

export interface IconModel extends IconShape {
  name: IconName;
}
