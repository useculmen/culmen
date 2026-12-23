export const sceneNames = ["nothing-yet", "no-results", "all-done", "offline"] as const;

export type SceneName = (typeof sceneNames)[number];

export type SceneFill = "surface" | "body" | "quiet" | "ground" | "peak";

export type SceneStroke = "line" | "faint" | "peak" | "mark";

export interface SceneShape {
  d: string;
  fill?: SceneFill;
  stroke?: SceneStroke;
  width?: number;
}

export interface SceneDrawing {
  name: SceneName;
  shapes: readonly SceneShape[];
}

export const nothingYetScene: SceneDrawing = {
  name: "nothing-yet",
  shapes: [
    { d: "M38 134a62 6 0 1 0 124 0a62 6 0 1 0-124 0z", fill: "ground" },
    {
      d: "M77.91 21.73l65.36 9.18a13 13 0 0 1 11.07 14.69l-5.57 39.61a13 13 0 0 1-14.68 11.06l-65.36-9.18a13 13 0 0 1-11.07-14.69l5.57-39.61a13 13 0 0 1 14.68-11.06z",
      fill: "quiet",
      stroke: "line",
    },
    {
      d: "M56 44h76a14 14 0 0 1 14 14v46a14 14 0 0 1-14 14H56a14 14 0 0 1-14-14V58a14 14 0 0 1 14-14z",
      fill: "body",
      stroke: "line",
    },
    { d: "M60 66h30M60 82h50", stroke: "line" },
    { d: "M123 110a23 23 0 1 0 46 0a23 23 0 1 0-46 0z", fill: "surface" },
    { d: "M127 110a19 19 0 1 0 38 0a19 19 0 1 0-38 0z", fill: "peak" },
    { d: "M146 101v18M137 110h18", stroke: "mark", width: 4 },
  ],
};

export const noResultsScene: SceneDrawing = {
  name: "no-results",
  shapes: [
    { d: "M34 134a62 6 0 1 0 124 0a62 6 0 1 0-124 0z", fill: "ground" },
    {
      d: "M44 26h78a14 14 0 0 1 14 14v60a14 14 0 0 1-14 14H44a14 14 0 0 1-14-14V40a14 14 0 0 1 14-14z",
      fill: "quiet",
      stroke: "line",
    },
    { d: "M48 48h52M48 68h30M48 88h18", stroke: "faint" },
    { d: "M148 108l20 20", stroke: "peak", width: 9 },
    {
      d: "M90 82a32 32 0 1 0 64 0a32 32 0 1 0-64 0z",
      fill: "body",
      stroke: "line",
      width: 4,
    },
    { d: "M104 76a19 19 0 0 1 12-12", stroke: "faint" },
  ],
};

export const allDoneScene: SceneDrawing = {
  name: "all-done",
  shapes: [
    { d: "M30 134a70 6 0 1 0 140 0a70 6 0 1 0-140 0z", fill: "ground" },
    {
      d: "M34 86l18-36a12 12 0 0 1 10.7-6.6h74.6a12 12 0 0 1 10.7 6.6l18 36v22a14 14 0 0 1-14 14H48a14 14 0 0 1-14-14z",
      fill: "surface",
      stroke: "line",
    },
    {
      d: "M34 86h32a6 6 0 0 1 6 6 10 10 0 0 0 10 10h36a10 10 0 0 0 10-10 6 6 0 0 1 6-6h32v22a14 14 0 0 1-14 14H48a14 14 0 0 1-14-14z",
      fill: "body",
      stroke: "line",
    },
    { d: "M76 46a24 24 0 1 0 48 0a24 24 0 1 0-48 0z", fill: "surface" },
    { d: "M80 46a20 20 0 1 0 40 0a20 20 0 1 0-40 0z", fill: "peak" },
    { d: "M91 46.5l6.5 6.5 12-13", stroke: "mark", width: 4 },
    { d: "M62 22l-6-7M138 22l6-7M100 14V6", stroke: "line" },
  ],
};

export const offlineScene: SceneDrawing = {
  name: "offline",
  shapes: [
    { d: "M34 134a66 6 0 1 0 132 0a66 6 0 1 0-132 0z", fill: "ground" },
    { d: "M8 112c28 0 20-36 46-36M192 40c-26 0-18 36-44 36", stroke: "line" },
    {
      d: "M65 54h12a11 11 0 0 1 11 11v22a11 11 0 0 1-11 11H65a11 11 0 0 1-11-11V65a11 11 0 0 1 11-11z",
      fill: "body",
      stroke: "line",
    },
    { d: "M88 66h13M88 86h13", stroke: "line", width: 5 },
    {
      d: "M129 52h8a11 11 0 0 1 11 11v26a11 11 0 0 1-11 11h-8a11 11 0 0 1-11-11V63a11 11 0 0 1 11-11z",
      fill: "quiet",
      stroke: "line",
    },
    {
      d: "M109.5 42V31M100 46l-7-8.5M119 46l7-8.5M109.5 110v11M100 106l-7 8.5M119 106l7 8.5",
      stroke: "peak",
      width: 4,
    },
  ],
};
