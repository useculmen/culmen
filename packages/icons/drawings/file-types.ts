export interface FileTypeShape {
  color: readonly [light: string, dark: string];
  line?: string;
  spots?: readonly string[];
  fine?: true;
  matches: readonly string[];
}

export const PAGE =
  "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z";

const HEIGHT = 5.7;
const LETTER_GAP = 1.75;

const letters: Record<string, { width: number; path: string }> = {
  A: { width: 4.2, path: "M0 5.7l2.1-5.7 2.1 5.7M0.75 3.9h2.7" },
  C: {
    width: 3.9,
    path: "M3.9 1.2a2.2 2.2 0 0 0-1.7-1.2c-1.3 0-2.2 1.2-2.2 2.85s0.9 2.85 2.2 2.85c0.75 0 1.35-0.45 1.7-1.2",
  },
  D: { width: 3.7, path: "M0 0h1.2a2.5 2.85 0 0 1 0 5.7h-1.2z" },
  E: { width: 3.1, path: "M3.1 0h-3.1v5.7h3.1M0 2.85h2.6" },
  G: {
    width: 4,
    path: "M3.9 1.2a2.2 2.2 0 0 0-1.7-1.2c-1.3 0-2.2 1.2-2.2 2.85s0.9 2.85 2.2 2.85 1.8-1 1.8-2.5h-1.5",
  },
  J: { width: 3.1, path: "M3.1 0v4a1.7 1.7 0 0 1-3.1 0.95" },
  K: { width: 3.5, path: "M0 0v5.7M3.4 0l-3.4 3.5M1.3 2.3l2.2 3.4" },
  L: { width: 3, path: "M0 0v5.7h3" },
  P: { width: 3.35, path: "M0 5.7v-5.7h1.6a1.75 1.75 0 0 1 0 3.5h-1.6" },
  R: { width: 3.5, path: "M0 5.7v-5.7h1.6a1.65 1.65 0 0 1 0 3.3h-1.6M1.7 3.3l1.8 2.4" },
  S: {
    width: 3.4,
    path: "M3.2 0.75c-0.35-0.5-0.9-0.75-1.5-0.75-0.9 0-1.55 0.5-1.55 1.3 0 1.9 3.2 1.05 3.2 2.95 0 0.9-0.75 1.45-1.65 1.45-0.75 0-1.35-0.3-1.7-0.85",
  },
  T: { width: 3.9, path: "M0 0h3.9M1.95 0v5.7" },
  V: { width: 4.2, path: "M0 0l2.1 5.7 2.1-5.7" },
  W: { width: 6.6, path: "M0 0l1.55 5.7 1.75-4.6 1.75 4.6 1.55-5.7" },
  Y: { width: 4, path: "M0 0l2 2.9 2-2.9M2 2.9v2.8" },
  Z: { width: 3.6, path: "M0 0h3.6l-3.6 5.7h3.6" },
  "8": {
    width: 3.2,
    path: "M0.25 1.35a1.35 1.35 0 1 0 2.7 0 1.35 1.35 0 1 0-2.7 0zM0 4.2a1.6 1.5 0 1 0 3.2 0 1.6 1.5 0 1 0-3.2 0z",
  },
  a: {
    width: 3.4,
    path: "M0 3.85a1.7 1.85 0 1 0 3.4 0 1.7 1.85 0 1 0-3.4 0zM3.4 2v3.7",
  },
  c: {
    width: 3,
    path: "M3 2.7a1.7 1.7 0 0 0-1.3-0.7c-1 0-1.7 0.8-1.7 1.85s0.7 1.85 1.7 1.85a1.7 1.7 0 0 0 1.3-0.7",
  },
  f: { width: 2.4, path: "M2.4 0.05c-1-0.2-1.7 0.3-1.7 1.5v4.15M0 2.3h2.2" },
  l: { width: 0.1, path: "M0 0v5.7" },
  o: { width: 3.6, path: "M0 3.85a1.8 1.85 0 1 0 3.6 0 1.8 1.85 0 1 0-3.6 0z" },
  r: { width: 2, path: "M0 2v3.7M0 3.7c0.1-1.1 0.9-1.7 2-1.6" },
  s: {
    width: 2.8,
    path: "M2.6 2.5c-0.3-0.35-0.7-0.5-1.2-0.5-0.75 0-1.2 0.35-1.2 0.85 0 1.3 2.5 0.65 2.5 1.9 0 0.6-0.55 0.95-1.3 0.95-0.6 0-1.1-0.2-1.4-0.6",
  },
  t: { width: 2.4, path: "M0.9 0.5v3.9a1.2 1.2 0 0 0 1.5 1.2M0 2h2.4" },
  u: { width: 3.2, path: "M0 2v2a1.6 1.7 0 0 0 3.2 0M3.2 2v3.7" },
  v: { width: 3.2, path: "M0 2l1.6 3.7 1.6-3.7" },
  w: { width: 4.8, path: "M0 2l1.15 3.7 1.25-3.2 1.25 3.2 1.15-3.7" },
  x: { width: 2.9, path: "M0 2l2.9 3.7M2.9 2l-2.9 3.7" },
  y: { width: 3.5, path: "M0 1.65l1.75 3.5M3.5 1.65l-2.1 4.4c-0.3 0.6-0.65 0.85-1.25 0.85" },
  "#": { width: 4, path: "M1.35 1.1l-0.6 3.5M3.25 1.1l-0.6 3.5M0.2 2h3.8M0 3.7h3.8" },
  "+": { width: 3, path: "M1.5 1.35v3M0 2.85h3" },
  "?": {
    width: 3,
    path: "M0 1.1c0.2-0.7 0.8-1.1 1.5-1.1 0.9 0 1.5 0.6 1.5 1.4 0 1.2-1.5 1.2-1.5 2.4M1.5 5.65v0.05",
  },
  "<": { width: 2.2, path: "M2.2 0.45l-2.2 2.4 2.2 2.4" },
  ">": { width: 2.2, path: "M0 0.45l2.2 2.4-2.2 2.4" },
};

const narrow: typeof letters = {
  C: { width: 2.5, path: "M2.5 1.15a1.25 1.25 0 0 0-2.5 0.1v3.2a1.25 1.25 0 0 0 2.5 0.1" },
  D: { width: 2.6, path: "M0 0h0.8a1.8 2.2 0 0 1 1.8 2.2v1.3a1.8 2.2 0 0 1-1.8 2.2h-0.8z" },
  F: { width: 2.2, path: "M2.2 0h-2.2v5.7M0 2.85h1.8" },
  P: { width: 2.5, path: "M0 5.7v-5.7h0.9a1.6 1.6 0 0 1 0 3.2h-0.9" },
  S: {
    width: 2.4,
    path: "M2.4 1.1a1.2 1.15 0 0 0-1.2-1.1c-0.75 0-1.2 0.55-1.2 1.3 0 1.7 2.4 1.35 2.4 3.1 0 0.8-0.5 1.3-1.2 1.3a1.2 1.15 0 0 1-1.2-1.1",
  },
};

const NARROW_GAP = 1.45;

const at = (path: string, dx: number, dy: number) =>
  path.replace(
    /M(-?[\d.]+) (-?[\d.]+)/g,
    (_, x: string, y: string) =>
      `M${Math.round((+x + dx) * 100) / 100} ${Math.round((+y + dy) * 100) / 100}`,
  );

function text(word: string, gap = LETTER_GAP, from = letters) {
  const shapes = [...word].map((letter) => from[letter]!);
  let x = 12 - (shapes.reduce((sum, { width }) => sum + width + gap, 0) - gap) / 2;
  return shapes
    .map(({ width, path }) => {
      const placed = at(path, x, 14 - HEIGHT / 2);
      x += width + gap;
      return placed;
    })
    .join("");
}

const dot = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0 ${r} ${r} 0 1 0 ${-2 * r} 0z`;

const box = (x: number, y: number, width: number, height: number, r: number) =>
  `M${x + r} ${y}h${width - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${height - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - width}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - height}a${r} ${r} 0 0 1 ${r} ${-r}z`;

const blue = ["#2563c9", "#7fb0ff"] as const;
const yellow = ["#8a6a00", "#f2cf4a"] as const;
const cyan = ["#0a6f8c", "#5fd4f0"] as const;
const amber = ["#8a5a00", "#f0b75a"] as const;
const orange = ["#c2410c", "#ff9a66"] as const;
const rust = ["#a2431f", "#f5a283"] as const;
const red = ["#c5221f", "#ff8f87"] as const;
const pink = ["#b0316a", "#ff94c0"] as const;
const magenta = ["#a83279", "#f59ad0"] as const;
const purple = ["#7a3fb5", "#cfa0ff"] as const;
const violet = ["#6d3fc9", "#b99cff"] as const;
const indigo = ["#4338ca", "#a5a0ff"] as const;
const sky = ["#0c6bb8", "#6fc0ff"] as const;
const teal = ["#0f7a68", "#62d6c1"] as const;
const green = ["#1f7a45", "#74d69b"] as const;
const leaf = ["#4a7a12", "#a9d65c"] as const;
const slate = ["#4a5a78", "#a9b8d4"] as const;
const brown = ["#7a5b2e", "#dcb87c"] as const;

const flask =
  "M10.7 10.6v2.5l-2.3 3.4a0.8 0.8 0 0 0 0.65 1.25h5.9a0.8 0.8 0 0 0 0.65-1.25l-2.3-3.4v-2.5M9.8 10.6h4.4";
const atom = {
  line: "M6.4 14A5.6 2.15 0 1 0 17.6 14 5.6 2.15 0 1 0 6.4 14zM9.2 9.15A5.6 2.15 60 1 0 14.8 18.85 5.6 2.15 60 1 0 9.2 9.15zM14.8 9.15A5.6 2.15 120 1 0 9.2 18.85 5.6 2.15 120 1 0 14.8 9.15z",
  spots: [dot(12, 14, 1.15)],
  fine: true,
} as const;
const seal =
  "M9.4 12.6a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0zM10.5 15.1l-0.7 3.1 2.2-1.1 2.2 1.1-0.7-3.1";
const cube = "M12 10.2l3.4 1.95v3.7l-3.4 1.95-3.4-1.95v-3.7z";

export const fileTypes = {
  other: { color: slate, matches: ["file"] },
  document: { color: slate, line: "M7.6 11.4h8.8M7.6 14h8.8M7.6 16.6h5", matches: ["document"] },
  typescript: { color: blue, line: text("TS"), matches: ["typescript"] },
  "typescript-types": { color: blue, line: text("<T>", 1.25), matches: ["typescript-def"] },
  "typescript-test": { color: blue, line: flask, matches: ["test-ts"] },
  "typescript-react": { color: blue, ...atom, matches: ["react_ts"] },
  javascript: { color: yellow, line: text("JS"), matches: ["javascript"] },
  "javascript-test": { color: yellow, line: flask, matches: ["test-js"] },
  "javascript-react": { color: cyan, ...atom, matches: ["react"] },
  "react-test": { color: cyan, line: flask, matches: ["test-jsx"] },
  json: {
    color: amber,
    line: "M10.3 10.75c-1.25 0-1.7 0.6-1.7 1.5v0.55c0 0.75-0.35 1.2-1.05 1.2 0.7 0 1.05 0.45 1.05 1.2v0.55c0 0.9 0.45 1.5 1.7 1.5M13.7 10.75c1.25 0 1.7 0.6 1.7 1.5v0.55c0 0.75 0.35 1.2 1.05 1.2-0.7 0-1.05 0.45-1.05 1.2v0.55c0 0.9-0.45 1.5-1.7 1.5",
    matches: ["json"],
  },
  yaml: {
    color: red,
    line: "M8.4 11.15l2 2.9 2-2.9M10.4 14.05v2.8",
    spots: [dot(15, 13, 1.05), dot(15, 16.4, 1.05)],
    matches: ["yaml"],
  },
  xml: { color: orange, line: text("<x>"), matches: ["xml"] },
  markdown: {
    color: slate,
    line: "M7.2 16.6v-5l2.2 2.5 2.2-2.5v5M15.2 11.4v5.2M13.6 15l1.6 1.7 1.6-1.7",
    matches: ["markdown"],
  },
  readme: {
    color: sky,
    line: "M12 12.1c-1.2-0.9-2.7-1.2-4.4-1.1v5.6c1.7-0.1 3.2 0.2 4.4 1.1 1.2-0.9 2.7-1.2 4.4-1.1v-5.6c-1.7-0.1-3.2 0.2-4.4 1.1zM12 12.1v5.6",
    matches: ["readme"],
  },
  license: {
    color: brown,
    line: "M8 14a4 4 0 1 0 8 0 4 4 0 1 0-8 0zM13.3 12.9a1.7 1.7 0 1 0 0 2.2",
    matches: ["license"],
  },
  changelog: {
    color: leaf,
    line: "M8.3 12.5a4 4 0 1 1-0.2 2.4M8 10.4v2.2h2.2M12 12v2.2l1.6 1",
    matches: ["changelog"],
  },
  html: {
    color: orange,
    line: "M9.4 11.6l-2.2 2.4 2.2 2.4M14.6 11.6l2.2 2.4-2.2 2.4M12.7 11l-1.4 6",
    matches: ["html"],
  },
  css: { color: violet, line: text("CSS", NARROW_GAP, narrow), fine: true, matches: ["css"] },
  sass: { color: pink, line: text("Sa"), matches: ["sass"] },
  tailwind: { color: cyan, line: text("tw"), matches: ["tailwindcss"] },
  vue: { color: green, line: text("Vu"), matches: ["vue"] },
  svelte: { color: orange, line: text("Sv"), matches: ["svelte"] },
  astro: { color: purple, line: text("As"), matches: ["astro"] },
  python: { color: sky, line: text("Py"), matches: ["python"] },
  notebook: {
    color: orange,
    line: "M9.4 11.2h-1.5v5.6h1.5M14.6 11.2h1.5v5.6h-1.5",
    spots: [dot(12, 14, 1.2)],
    matches: ["jupyter"],
  },
  go: { color: cyan, line: text("Go"), matches: ["go"] },
  rust: { color: rust, line: text("Rs"), matches: ["rust"] },
  java: {
    color: rust,
    line: "M8 12.4h6v2.8a2.6 2.6 0 0 1-2.6 2.6h-0.8a2.6 2.6 0 0 1-2.6-2.6zM14 13.1h0.7a1.5 1.5 0 0 1 0 3h-0.8M9.8 9.9v0.4M12.2 9.9v0.4",
    matches: ["java"],
  },
  swift: { color: orange, line: text("Sw"), matches: ["swift"] },
  c: { color: blue, line: text("C"), matches: ["c"] },
  cpp: { color: blue, line: text("C+"), matches: ["cpp"] },
  csharp: { color: purple, line: text("C#"), matches: ["csharp"] },
  php: { color: indigo, line: text("<?"), matches: ["php"] },
  ruby: {
    color: red,
    line: "M9.7 11h4.6l2.1 2.5-4.4 4.2-4.4-4.2zM7.6 13.5h8.8",
    matches: ["ruby"],
  },
  lua: { color: indigo, line: text("Lu"), matches: ["lua"] },
  dart: { color: teal, line: text("Da"), matches: ["dart"] },
  elixir: {
    color: purple,
    line: "M12 10.2c1.7 2.2 3 3.6 3 5a3 3 0 0 1-6 0c0-1.4 1.3-2.8 3-5z",
    matches: ["elixir"],
  },
  haskell: {
    color: violet,
    line: "M9.2 10.6c1.3-0.2 1.8 0.4 2.2 1.5l1.9 4.9c0.3 0.7 0.8 0.8 1.5 0.6M11.9 13.4l-2.7 4.3",
    matches: ["haskell"],
  },
  scala: { color: red, line: text("Sc"), matches: ["scala"] },
  r: { color: blue, line: text("R"), matches: ["r"] },
  julia: { color: purple, line: text("Jl"), matches: ["julia"] },
  zig: { color: amber, line: text("Z"), matches: ["zig"] },
  nix: {
    color: sky,
    line: "M12 10.2v7.6M8.7 12.1l6.6 3.8M15.3 12.1l-6.6 3.8",
    matches: ["nix"],
  },
  shell: { color: green, line: "M8.2 11.3l2.7 2.7-2.7 2.7M12.9 16.8h3", matches: ["console"] },
  database: {
    color: magenta,
    line: "M8.1 11.7c0-0.9 1.75-1.55 3.9-1.55s3.9 0.65 3.9 1.55-1.75 1.55-3.9 1.55-3.9-0.65-3.9-1.55zM8.1 11.7v4.6c0 0.9 1.75 1.55 3.9 1.55s3.9-0.65 3.9-1.55v-4.6",
    matches: ["database"],
  },
  graphql: {
    color: pink,
    line: "M12 11.2l-3.4 5.6h6.8z",
    spots: [dot(12, 11.2, 1.4), dot(8.6, 16.8, 1.4), dot(15.4, 16.8, 1.4)],
    matches: ["graphql"],
  },
  prisma: { color: teal, line: text("Pr"), matches: ["prisma"] },
  http: {
    color: green,
    line: "M7.7 12.3h8.4M14.2 10.3l2 2-2 2M16.3 16h-8.4M9.8 14l-2 2 2 2",
    matches: ["http"],
  },
  settings: {
    color: slate,
    line: "M12 9.91C12.61 9.91 12.71 10.78 13.26 11.02 13.81 11.25 14.48 10.69 14.89 11.11 15.33 11.53 14.78 12.22 15.01 12.79 15.23 13.33 16.09 13.41 16.09 14 16.09 14.61 15.22 14.71 14.98 15.26 14.75 15.81 15.31 16.48 14.89 16.89 14.47 17.33 13.78 16.78 13.21 17.01 12.67 17.23 12.59 18.09 12 18.09 11.39 18.09 11.29 17.22 10.74 16.98 10.19 16.75 9.52 17.31 9.11 16.89 8.67 16.47 9.22 15.78 8.99 15.21 8.77 14.67 7.91 14.59 7.91 14 7.91 13.39 8.78 13.29 9.02 12.74 9.25 12.19 8.69 11.52 9.11 11.11 9.53 10.67 10.22 11.22 10.79 10.99 11.33 10.77 11.41 9.91 12 9.91z",
    spots: [dot(12, 14, 1.25)],
    matches: ["settings"],
  },
  config: {
    color: slate,
    line: "M7.6 12.1h1.2M12.4 12.1h4M7.6 16h4M15.2 16h1.2",
    spots: [dot(10.6, 12.1, 1.5), dot(13.4, 16, 1.5)],
    matches: ["tune"],
  },
  lock: {
    color: slate,
    line: "M10 13v-1a2 2 0 0 1 4 0v1",
    spots: [box(8.6, 13, 6.8, 4.7, 1.3)],
    matches: ["lock"],
  },
  key: {
    color: amber,
    line: `${dot(9.6, 15.8, 2)}M11.05 14.35l4.35-4.15M13.6 11.9l1.7 1.7`,
    matches: ["key"],
  },
  certificate: { color: green, line: seal, matches: ["certificate"] },
  log: {
    color: slate,
    line: "M10.8 11.2h5.6M10.8 14h5.6M10.8 16.8h5.6",
    spots: [dot(8, 11.2, 0.95), dot(8, 14, 0.95), dot(8, 16.8, 0.95)],
    matches: ["log"],
  },
  diff: { color: teal, line: "M12 10.2v4.4M9.8 12.4h4.4M9.8 17.4h4.4", matches: ["diff"] },
  git: {
    color: orange,
    line: "M9.2 12.6v3M14.8 12.6c0 1.6-1.2 2.1-2.8 2.1h-1.2",
    spots: [dot(9.2, 11.4, 1.35), dot(9.2, 16.9, 1.35), dot(14.8, 11.4, 1.35)],
    matches: ["git"],
  },
  container: {
    color: sky,
    spots: [
      box(7.4, 14.3, 2.6, 2.6, 0.6),
      box(10.7, 14.3, 2.6, 2.6, 0.6),
      box(14, 14.3, 2.6, 2.6, 0.6),
      box(10.7, 11, 2.6, 2.6, 0.6),
    ],
    matches: ["docker"],
  },
  kubernetes: { color: blue, line: text("K8"), matches: ["kubernetes"] },
  terraform: { color: violet, line: text("Tf"), matches: ["terraform"] },
  node: { color: leaf, line: cube, matches: ["nodejs"] },
  package: {
    color: red,
    line: `${cube}M8.6 12.15l3.4 1.95 3.4-1.95M12 14.1v3.7`,
    matches: ["npm"],
  },
  vite: {
    color: indigo,
    line: "M13 10.2l-4.1 4.5h3l-0.9 3.3 4.1-4.5h-3z",
    matches: ["vite"],
  },
  vitest: { color: leaf, line: "M8.2 14.3l2.5 2.5 5.1-5.4", matches: ["vitest"] },
  lint: {
    color: indigo,
    line: "M7.2 11.4h9.6M7.2 16.5l1.6-1.5 1.6 1.5 1.6-1.5 1.6 1.5 1.6-1.5 1.6 1.5",
    matches: ["eslint"],
  },
  format: {
    color: pink,
    line: "M7.6 11.2h4.6M15.4 11.2h1M7.6 14h1.6M12.4 14h4M7.6 16.8h5.8",
    matches: ["prettier"],
  },
  storybook: {
    color: pink,
    spots: [
      "M12 8.9l1.9 1.9-1.9 1.9-1.9-1.9z",
      "M12 15.3l1.9 1.9-1.9 1.9-1.9-1.9z",
      "M8.8 12.1l1.9 1.9-1.9 1.9-1.9-1.9z",
      "M15.2 12.1l1.9 1.9-1.9 1.9-1.9-1.9z",
    ],
    matches: ["storybook"],
  },
  design: {
    color: purple,
    line: `${dot(10.3, 12.7, 2.5)}M14.2 12.7h0.9a0.9 0.9 0 0 1 0.9 0.9v3.3a0.9 0.9 0 0 1-0.9 0.9h-3.3a0.9 0.9 0 0 1-0.9-0.9v-0.3`,
    matches: ["figma"],
  },
  image: {
    color: teal,
    line: "M7.5 17.1l2.7-3.5 2.1 2.4 1.2-1.3 3 2.4",
    spots: [dot(14.6, 11.4, 1.15)],
    matches: ["image"],
  },
  vector: {
    color: amber,
    line: "M8.4 16c0-2.8 1.6-4.6 3.6-4.6s3.6 1.8 3.6 4.6",
    spots: [
      box(7.3, 15.4, 2.2, 2.2, 0.4),
      box(14.5, 15.4, 2.2, 2.2, 0.4),
      box(10.9, 10.3, 2.2, 2.2, 0.4),
    ],
    matches: ["svg"],
  },
  font: { color: red, line: text("Aa"), matches: ["font"] },
  audio: {
    color: pink,
    line: "M10.6 16.3v-5l4.5-0.9v4.9",
    spots: [dot(9.4, 16.4, 1.4), dot(13.9, 15.5, 1.4)],
    matches: ["audio"],
  },
  video: {
    color: indigo,
    spots: [
      "M9.9 11.3a0.8 0.8 0 0 1 1.2-0.7l4.3 2.7a0.8 0.8 0 0 1 0 1.4l-4.3 2.7a0.8 0.8 0 0 1-1.2-0.7z",
    ],
    matches: ["video"],
  },
  pdf: { color: red, line: text("PDF", NARROW_GAP, narrow), fine: true, matches: ["pdf"] },
  word: { color: blue, line: text("W"), matches: ["word"] },
  presentation: {
    color: orange,
    line: "M11.2 11.1a3.5 3.5 0 1 0 3.5 3.5h-3.5zM13.7 10.1a3 3 0 0 1 2.4 2.4h-2.4z",
    matches: ["powerpoint"],
  },
  spreadsheet: {
    color: green,
    line: `${box(7.6, 10.9, 8.8, 6.6, 1.2)}M7.6 14.2h8.8M12 10.9v6.6`,
    matches: ["table"],
  },
  archive: {
    color: brown,
    line: `${box(7.7, 10.6, 8.6, 2.4, 0.6)}M8.6 13v3.4a1.2 1.2 0 0 0 1.2 1.2h4.4a1.2 1.2 0 0 0 1.2-1.2v-3.4M11 15.2h2`,
    matches: ["zip"],
  },
} satisfies Record<string, FileTypeShape>;

export type FileType = keyof typeof fileTypes;
