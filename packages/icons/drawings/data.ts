import type { Drawings } from "../scripts/draw.ts";

export default {
  table: {
    means: "Rows and columns",
    words: ["spreadsheet", "rows"],
    body: [
      "M6.5 3.75h11a3.75 3.75 0 0 1 3.75 3.75v9a3.75 3.75 0 0 1-3.75 3.75h-11a3.75 3.75 0 0 1-3.75-3.75v-9a3.75 3.75 0 0 1 3.75-3.75z",
    ],
    detail: "M2.75 9h18.5M8.75 9v11.25",
    spots: [
      "M13.5 12.1h3a1.5 1.5 0 0 1 1.5 1.5v1.9a1.5 1.5 0 0 1-1.5 1.5h-3a1.5 1.5 0 0 1-1.5-1.5v-1.9a1.5 1.5 0 0 1 1.5-1.5z",
    ],
    motion: "pop",
    origin: [15, 14.6],
  },
  "row-add": {
    means: "Add a row",
    words: ["insert row"],
    body: [
      "M5.75 3.5h12.5a3 3 0 0 1 3 3v2.25a3 3 0 0 1-3 3h-12.5a3 3 0 0 1-3-3v-2.25a3 3 0 0 1 3-3z",
    ],
    detail: "M12 3.5v8.25",
    peak: "M12 15v6M9 18h6",
    motion: "pop",
    origin: [12, 18],
  },
  "column-add": {
    means: "Add a column",
    words: ["insert column"],
    body: [
      "M6.5 2.75h2.25a3 3 0 0 1 3 3v12.5a3 3 0 0 1-3 3h-2.25a3 3 0 0 1-3-3v-12.5a3 3 0 0 1 3-3z",
    ],
    detail: "M3.5 12h8.25",
    peak: "M18 9v6M15 12h6",
    motion: "pop",
    origin: [18, 12],
  },
  pivot: {
    means: "Turn rows into columns",
    words: ["cross table", "summarize"],
    body: [
      "M4.55 2.75h1.9a1.8 1.8 0 0 1 1.8 1.8v1.9a1.8 1.8 0 0 1-1.8 1.8h-1.9a1.8 1.8 0 0 1-1.8-1.8v-1.9a1.8 1.8 0 0 1 1.8-1.8z",
    ],
    line: "M12.25 5.5h8.25M5.5 12.25v8.25",
    peak: "M12 18.75h3.75a3 3 0 0 0 3-3V12M15.9 14.6l2.85-2.85 2.85 2.85",
    motion: "draw",
  },
  formula: {
    means: "A value that is worked out",
    words: ["function", "calculate"],
    line: "M16.5 4.5c-2.9-1.3-4.9-0.2-5.4 2.9L9.3 17c-0.5 2.9-2.2 3.9-4.8 2.9M6.5 10h8",
    peak: "M15 13.75l5.25 6M20.25 13.75l-5.25 6",
    motion: "pop",
    origin: [17.6, 16.75],
  },
  group: {
    means: "Keep items together",
    words: ["cluster", "combine"],
    body: [
      "M8 6.5h1.6a1.5 1.5 0 0 1 1.5 1.5v1.6a1.5 1.5 0 0 1-1.5 1.5h-1.6a1.5 1.5 0 0 1-1.5-1.5v-1.6a1.5 1.5 0 0 1 1.5-1.5z",
    ],
    line: "M3.25 7V5.75a2.5 2.5 0 0 1 2.5-2.5H7M17 3.25h1.25a2.5 2.5 0 0 1 2.5 2.5V7M20.75 17v1.25a2.5 2.5 0 0 1-2.5 2.5H17M7 20.75H5.75a2.5 2.5 0 0 1-2.5-2.5V17",
    spots: [
      "M14.4 12.9h1.6a1.5 1.5 0 0 1 1.5 1.5v1.6a1.5 1.5 0 0 1-1.5 1.5h-1.6a1.5 1.5 0 0 1-1.5-1.5v-1.6a1.5 1.5 0 0 1 1.5-1.5z",
    ],
    motion: "pop",
    origin: [15.25, 15.25],
  },
  chart: {
    means: "Compare amounts",
    words: ["bar chart", "graph"],
    body: [
      "M4.5 12.25h0.5a1.5 1.5 0 0 1 1.5 1.5v5.5a1.5 1.5 0 0 1-1.5 1.5h-0.5a1.5 1.5 0 0 1-1.5-1.5v-5.5a1.5 1.5 0 0 1 1.5-1.5z",
      "M11 8h0.5a1.5 1.5 0 0 1 1.5 1.5v9.75a1.5 1.5 0 0 1-1.5 1.5h-0.5a1.5 1.5 0 0 1-1.5-1.5v-9.75a1.5 1.5 0 0 1 1.5-1.5z",
    ],
    spots: [
      "M17.9 3.25h0.8a1.9 1.9 0 0 1 1.9 1.9v13.7a1.9 1.9 0 0 1-1.9 1.9h-0.8a1.9 1.9 0 0 1-1.9-1.9v-13.7a1.9 1.9 0 0 1 1.9-1.9z",
    ],
    motion: "grow",
    origin: [18.6, 20.75],
  },
  "chart-line": {
    means: "Change over time",
    words: ["line graph", "trend"],
    line: "M3.5 3.5v13.25a3.75 3.75 0 0 0 3.75 3.75H20.5",
    peak: "M7.5 14.5l3.6-4.2 3.2 2.6 5.4-6.8",
    motion: "draw",
  },
  "chart-area": {
    means: "Amount over time",
    words: ["area graph"],
    body: [
      "M3.5 11.45a2 2 0 0 1 0.6-1.4l3.7-3.9a1.6 1.6 0 0 1 2.2-0.1l3 2.5a1.6 1.6 0 0 0 2.2-0.1l3-3.1a1.35 1.35 0 0 1 2.3 0.95v9.2a3.25 3.25 0 0 1-3.25 3.25H6.75a3.25 3.25 0 0 1-3.25-3.25z",
    ],
    peak: "M7.5 15.3h9",
    motion: "draw",
  },
  "chart-pie": {
    means: "Parts of a whole",
    words: ["donut", "share"],
    body: [
      "M10 5.2a1.3 1.3 0 0 0-1.6-1.25 8.75 8.75 0 1 0 11.65 11.65A1.3 1.3 0 0 0 18.8 14h-6.3a2.5 2.5 0 0 1-2.5-2.5z",
    ],
    spots: [
      "M13.5 4.1a1.25 1.25 0 0 1 1.6-1.2 8.7 8.7 0 0 1 6 6 1.25 1.25 0 0 1-1.2 1.6h-4.4a2 2 0 0 1-2-2z",
    ],
    motion: "fly",
  },
  "chart-scatter": {
    means: "How two values relate",
    words: ["dots", "correlation"],
    line: "M3.5 3.5v13.25a3.75 3.75 0 0 0 3.75 3.75H20.5",
    spots: [
      "M6.8 14a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0z",
      "M11 8.6a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0z",
      "M16 12.8a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0z",
      "M17 5.4a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0z",
    ],
    motion: "rise",
  },
  funnel: {
    means: "How many are left at each step",
    words: ["conversion", "stages"],
    body: [
      "M3.77 6.12A1.6 1.6 0 0 1 5 3.5L19 3.5A1.6 1.6 0 0 1 20.23 6.12L15.12 12.31A1.6 1.6 0 0 0 14.75 13.33L14.75 18.6A1.6 1.6 0 0 1 13.15 20.2L10.85 20.2A1.6 1.6 0 0 1 9.25 18.6L9.25 13.33A1.6 1.6 0 0 0 8.88 12.31z",
    ],
    peak: "M9.6 7h4.8",
    motion: "dip",
  },
  heatmap: {
    means: "Where values are high",
    words: ["density", "matrix"],
    body: [
      "M5.45 3.25h2.6a2.2 2.2 0 0 1 2.2 2.2v2.6a2.2 2.2 0 0 1-2.2 2.2h-2.6a2.2 2.2 0 0 1-2.2-2.2v-2.6a2.2 2.2 0 0 1 2.2-2.2z",
      "M15.95 13.75h2.6a2.2 2.2 0 0 1 2.2 2.2v2.6a2.2 2.2 0 0 1-2.2 2.2h-2.6a2.2 2.2 0 0 1-2.2-2.2v-2.6a2.2 2.2 0 0 1 2.2-2.2z",
    ],
    spots: [
      "M13.65 6.75a3.6 3.6 0 1 0 7.2 0 3.6 3.6 0 1 0-7.2 0z",
      "M4.75 17.25a2 2 0 1 0 4 0 2 2 0 1 0-4 0z",
    ],
    motion: "pop",
    origin: [17.25, 6.75],
  },
  "trending-up": {
    means: "Going up",
    words: ["growth", "increase"],
    line: "M3 17.25l5.6-5.9 3.9 3.6",
    peak: "M14.6 12.4l6.2-6.4M15.25 5.75H21v5.75",
    motion: "fly",
  },
  "trending-down": {
    means: "Going down",
    words: ["decline", "decrease"],
    line: "M3 6.75l5.6 5.9 3.9-3.6",
    peak: "M14.6 11.6l6.2 6.4M15.25 18.25H21V12.5",
    motion: "dip",
  },
  dashboard: {
    means: "The main numbers together",
    words: ["overview", "home"],
    body: [
      "M5.45 3.25h2.6a2.2 2.2 0 0 1 2.2 2.2v5.6a2.2 2.2 0 0 1-2.2 2.2h-2.6a2.2 2.2 0 0 1-2.2-2.2v-5.6a2.2 2.2 0 0 1 2.2-2.2z",
      "M5.05 16.75h3.4a1.8 1.8 0 0 1 1.8 1.8v0.4a1.8 1.8 0 0 1-1.8 1.8h-3.4a1.8 1.8 0 0 1-1.8-1.8v-0.4a1.8 1.8 0 0 1 1.8-1.8z",
      "M15.95 10.75h2.6a2.2 2.2 0 0 1 2.2 2.2v5.6a2.2 2.2 0 0 1-2.2 2.2h-2.6a2.2 2.2 0 0 1-2.2-2.2v-5.6a2.2 2.2 0 0 1 2.2-2.2z",
    ],
    spots: [
      "M15.55 3.25h3.4a1.8 1.8 0 0 1 1.8 1.8v0.4a1.8 1.8 0 0 1-1.8 1.8h-3.4a1.8 1.8 0 0 1-1.8-1.8v-0.4a1.8 1.8 0 0 1 1.8-1.8z",
    ],
    motion: "pop",
    origin: [17.25, 5.25],
  },
  metric: {
    means: "One number to watch",
    words: ["gauge", "kpi"],
    line: "M4.6 18.6a9.25 9.25 0 1 1 14.8 0",
    spots: ["M10.3 13.4a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0z"],
    peak: "M12 13.5l3.9-3.9",
    motion: "pop",
    origin: [12, 13.4],
  },
  target: {
    means: "The number to reach",
    words: ["aim", "bullseye"],
    body: ["M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z"],
    detail: "M12 6.6a5.4 5.4 0 1 0 5.4 5.4",
    spots: ["M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0z"],
    motion: "pop",
    origin: [12, 12],
  },
  database: {
    means: "Where data is stored",
    words: ["storage", "sql"],
    body: [
      "M12 2.9c4.6 0 8 1.4 8 3.3v11.6c0 1.9-3.4 3.3-8 3.3s-8-1.4-8-3.3V6.2c0-1.9 3.4-3.3 8-3.3z",
    ],
    detail: "M4 6.4c0 1.9 3.4 3.3 8 3.3s8-1.4 8-3.3",
    peak: "M8.25 15.4c1.1 0.25 2.35 0.35 3.75 0.35s2.65-0.1 3.75-0.35",
    motion: "draw",
  },
  percent: {
    means: "A share of a hundred",
    words: ["percentage", "rate"],
    line: "M18.75 5.25L5.25 18.75",
    spots: [
      "M4.15 6.75a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0z",
      "M14.65 17.25a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0z",
    ],
    motion: "pop",
    origin: [12, 12],
  },
  calculator: {
    means: "Work out a sum",
    words: ["math", "sum"],
    body: ["M8 2.75h8a4 4 0 0 1 4 4v10.5a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4v-10.5a4 4 0 0 1 4-4z"],
    detail: "M8.25 12.25h0.01M12 12.25h0.01M8.25 16.75h0.01M12 16.75h0.01M15.75 12.25v4.5",
    spots: [
      "M8.6 6h6.8a1.2 1.2 0 0 1 1.2 1.2v0.2a1.2 1.2 0 0 1-1.2 1.2h-6.8a1.2 1.2 0 0 1-1.2-1.2v-0.2a1.2 1.2 0 0 1 1.2-1.2z",
    ],
    motion: "pop",
    origin: [12, 7.3],
    filled: true,
  },
  number: {
    means: "A field for numbers",
    words: ["digits", "numeric"],
    body: ["M6.75 4.5h10.5a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-7a4 4 0 0 1 4-4z"],
    peak: "M7 9.9L8.9 8.6v6.8M12.4 10.2a1.9 1.9 0 1 1 3.3 1.3l-3.4 3.9h4.1",
    motion: "draw",
  },
  "text-field": {
    means: "A field for text",
    words: ["input", "cursor"],
    line: "M12.5 7H6a3.25 3.25 0 0 0-3.25 3.25v3.5A3.25 3.25 0 0 0 6 17h6.5M20 7.2a3.25 3.25 0 0 1 1.25 2.6v4.4A3.25 3.25 0 0 1 20 16.8M7 12h3.5",
    peak: "M16.25 4.5v15M14 3.75c1.2 0 2.25 0.3 2.25 1.5 0-1.2 1.05-1.5 2.25-1.5M14 20.25c1.2 0 2.25-0.3 2.25-1.5 0 1.2 1.05 1.5 2.25 1.5",
    motion: "blink",
    origin: [16.25, 12],
  },
  "date-field": {
    means: "A field for dates",
    words: ["day", "input"],
    body: ["M6.75 5.5h10.5a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-5a4 4 0 0 1 4-4z"],
    detail: "M5.7 12h0.01M12 12h0.01M18.3 12h0.01",
    peak: "M9.4 9.25l-0.8 5.5M15.4 9.25l-0.8 5.5",
    motion: "draw",
  },
  json: {
    means: "Data written as code",
    words: ["object", "data"],
    line: "M8.5 3.75H8A2.75 2.75 0 0 0 5.25 6.5v2.75A2.75 2.75 0 0 1 3 12a2.75 2.75 0 0 1 2.25 2.75v2.75A2.75 2.75 0 0 0 8 20.25h0.5M15.5 3.75h0.5a2.75 2.75 0 0 1 2.75 2.75v2.75A2.75 2.75 0 0 0 21 12a2.75 2.75 0 0 0-2.25 2.75v2.75A2.75 2.75 0 0 1 16 20.25h-0.5",
    spots: [
      "M8 12a1.4 1.4 0 1 0 2.8 0 1.4 1.4 0 1 0-2.8 0z",
      "M13.2 12a1.4 1.4 0 1 0 2.8 0 1.4 1.4 0 1 0-2.8 0z",
    ],
    motion: "rise",
  },
} satisfies Drawings;
