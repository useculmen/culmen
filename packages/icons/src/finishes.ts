export interface Surface {
  color: string;
  edge: string;
}

export interface Finish {
  base: Surface;
  detail: Surface;
  peak: Surface;
  roughness?: number;
  metalness?: number;
  opacity?: number;
}

export const finishes = {
  porcelain: {
    base: { color: "#e3eafc", edge: "#2c4290" },
    detail: { color: "#8f9dbf", edge: "#2c4290" },
    peak: { color: "#1433e6", edge: "#0a1a8c" },
  },
  graphite: {
    base: { color: "#1c2130", edge: "#05070d" },
    detail: { color: "#5d6a8a", edge: "#05070d" },
    peak: { color: "#4d7dff", edge: "#1d3fa8" },
    roughness: 0.3,
    metalness: 0.25,
  },
  sunrise: {
    base: { color: "#ffc3a3", edge: "#93360f" },
    detail: { color: "#d9764f", edge: "#93360f" },
    peak: { color: "#e01f1a", edge: "#8c0f0c" },
  },
  meadow: {
    base: { color: "#b4ebc8", edge: "#0f5c33" },
    detail: { color: "#4fae78", edge: "#0f5c33" },
    peak: { color: "#04693b", edge: "#023d22" },
  },
  glass: {
    base: { color: "#7fa2ff", edge: "#2a49c8" },
    detail: { color: "#eef3ff", edge: "#2a49c8" },
    peak: { color: "#1230e0", edge: "#0a1a8c" },
    roughness: 0.12,
    opacity: 0.42,
  },
} satisfies Record<string, Finish>;

export type FinishName = keyof typeof finishes;
