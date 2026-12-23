export const sceneNames = [
  "nothing-yet",
  "no-results",
  "all-done",
  "offline",
  "error",
  "no-access",
  "not-found",
  "welcome",
  "drop-files",
  "agent-working",
  "nothing-selected",
  "setup-done",
] as const;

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

export const errorScene: SceneDrawing = {
  name: "error",
  shapes: [
    { d: "M38 134a62 6 0 1 0 124 0a62 6 0 1 0-124 0z", fill: "ground" },
    {
      d: "M48 30h96a14 14 0 0 1 14 14v62a14 14 0 0 1-14 14H48a14 14 0 0 1-14-14V44a14 14 0 0 1 14-14z",
      fill: "body",
      stroke: "line",
    },
    { d: "M34 54h124", stroke: "line" },
    { d: "M50 42h.01M62 42h.01M74 42h.01", stroke: "line", width: 5 },
    { d: "M84 70l-10 14h16l-10 14", stroke: "faint" },
    { d: "M112 74h28M112 90h16", stroke: "faint" },
    { d: "M133 34a23 23 0 1 0 46 0a23 23 0 1 0-46 0z", fill: "surface" },
    { d: "M137 34a19 19 0 1 0 38 0a19 19 0 1 0-38 0z", fill: "peak" },
    { d: "M156 24v12M156 43.500v.01", stroke: "mark", width: 4 },
  ],
};

export const noAccessScene: SceneDrawing = {
  name: "no-access",
  shapes: [
    { d: "M46 134a54 6 0 1 0 108 0a54 6 0 1 0-108 0z", fill: "ground" },
    { d: "M76 68V50a24 24 0 0 1 48 0v18", stroke: "line" },
    {
      d: "M72 66h56a16 16 0 0 1 16 16v26a16 16 0 0 1-16 16H72a16 16 0 0 1-16-16V82a16 16 0 0 1 16-16z",
      fill: "body",
      stroke: "line",
    },
    {
      d: "M91 90a9 9 0 1 1 13.500 7.800l1.500 12.200h-12l1.500-12.200a9 9 0 0 1-4.500-7.800z",
      fill: "peak",
      stroke: "peak",
      width: 2,
    },
    { d: "M160 58l8-6M164 76h10M36 76h-10M40 58l-8-6", stroke: "faint" },
  ],
};

export const notFoundScene: SceneDrawing = {
  name: "not-found",
  shapes: [
    { d: "M34 134a66 6 0 1 0 132 0a66 6 0 1 0-132 0z", fill: "ground" },
    { d: "M32 56l44-14 48 14 44-14v64l-44 14-48-14-44 14z", fill: "quiet", stroke: "line" },
    { d: "M76 42v64M124 56v64", stroke: "faint" },
    { d: "M100 98c-14-16-21-27-21-37a21 21 0 0 1 42 0c0 10-7 21-21 37z", fill: "peak" },
    { d: "M94 55l12 12M106 55l-12 12", stroke: "mark", width: 4 },
  ],
};

export const welcomeScene: SceneDrawing = {
  name: "welcome",
  shapes: [
    { d: "M32 134a72 6 0 1 0 144 0a72 6 0 1 0-144 0z", fill: "ground" },
    { d: "M92 44V12", stroke: "line" },
    { d: "M92 12h26l-7 9 7 9H92z", fill: "peak", stroke: "peak", width: 2 },
    {
      d: "M28 124l55-78a11 11 0 0 1 18 0l30 43 9-12a9 9 0 0 1 14.500 0L184 124z",
      fill: "body",
      stroke: "line",
    },
    { d: "M72 62l10 9 10-8 10 8 9-8", stroke: "line" },
    { d: "M40 30h14M34 44h8M150 36h14", stroke: "faint" },
  ],
};

export const dropFilesScene: SceneDrawing = {
  name: "drop-files",
  shapes: [
    { d: "M38 134a62 6 0 1 0 124 0a62 6 0 1 0-124 0z", fill: "ground" },
    { d: "M38 92l16-24h92l16 24", fill: "quiet", stroke: "line" },
    {
      d: "M84 22h32a10 10 0 0 1 10 10v58a10 10 0 0 1-10 10H84a10 10 0 0 1-10-10V32a10 10 0 0 1 10-10z",
      fill: "surface",
      stroke: "line",
    },
    { d: "M100 40v30M88 59l12 12 12-12", stroke: "peak", width: 5 },
    { d: "M38 92h124v20a14 14 0 0 1-14 14H52a14 14 0 0 1-14-14z", fill: "body", stroke: "line" },
    { d: "M84 108h32", stroke: "line" },
  ],
};

export const agentWorkingScene: SceneDrawing = {
  name: "agent-working",
  shapes: [
    { d: "M38 134a62 6 0 1 0 124 0a62 6 0 1 0-124 0z", fill: "ground" },
    {
      d: "M48 30h88a14 14 0 0 1 14 14v62a14 14 0 0 1-14 14H48a14 14 0 0 1-14-14V44a14 14 0 0 1 14-14z",
      fill: "quiet",
      stroke: "line",
    },
    { d: "M52 54h58M52 72h40", stroke: "line" },
    { d: "M52 90h22", stroke: "faint" },
    {
      d: "M142 72c3 15 9 21 24 24-15 3-21 9-24 24-3-15-9-21-24-24 15-3 21-9 24-24zM170 48c1.500 6 3.500 8 9.500 9.500-6 1.500-8 3.500-9.500 9.500-1.500-6-3.500-8-9.500-9.500 6-1.500 8-3.500 9.500-9.500z",
      fill: "peak",
      stroke: "peak",
      width: 2,
    },
  ],
};

export const nothingSelectedScene: SceneDrawing = {
  name: "nothing-selected",
  shapes: [
    { d: "M38 134a62 6 0 1 0 124 0a62 6 0 1 0-124 0z", fill: "ground" },
    {
      d: "M36 30h38a12 12 0 0 1 12 12v66a12 12 0 0 1-12 12H36a12 12 0 0 1-12-12V42a12 12 0 0 1 12-12z",
      fill: "body",
      stroke: "line",
    },
    { d: "M38 50h34M38 68h34M38 86h20", stroke: "line" },
    {
      d: "M110 30h54a12 12 0 0 1 12 12v66a12 12 0 0 1-12 12H110a12 12 0 0 1-12-12V42a12 12 0 0 1 12-12z",
      fill: "quiet",
      stroke: "line",
    },
    { d: "M116 52h42", stroke: "faint" },
    { d: "M104 78l12 44 10-16 18-5z", fill: "peak", stroke: "peak", width: 4 },
  ],
};

export const setupDoneScene: SceneDrawing = {
  name: "setup-done",
  shapes: [
    { d: "M50 134a50 6 0 1 0 100 0a50 6 0 1 0-100 0z", fill: "ground" },
    {
      d: "M70 40H56a4 4 0 0 0-4 4c0 14 8 24 21 26M130 40h14a4 4 0 0 1 4 4c0 14-8 24-21 26",
      stroke: "line",
    },
    { d: "M100 88v20", stroke: "line" },
    { d: "M70 26h60v32a30 30 0 0 1-60 0z", fill: "body", stroke: "line" },
    {
      d: "M100.0 40.0L103.53 49.15L113.31 49.67L105.71 55.85L108.23 65.33L100.0 60.0L91.77 65.33L94.29 55.85L86.69 49.67L96.47 49.15z",
      fill: "peak",
      stroke: "peak",
      width: 3,
    },
    { d: "M76 124a12 12 0 0 1 12-12h24a12 12 0 0 1 12 12z", fill: "quiet", stroke: "line" },
    { d: "M42 20l-6-7M158 20l6-7", stroke: "faint" },
  ],
};
