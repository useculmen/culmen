import type { IconDrawing } from "./drawing.ts";
import type { FileTypeIconName } from "./files.ts";

export const fileTypeDrawings: Record<FileTypeIconName, IconDrawing> = {
  "file-type-other": {
    name: "file-type-other",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        stroke: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
      },
    ],
  },
  "file-type-document": {
    name: "file-type-document",
    paths: [
      {
        d: "M3.86 7.19h16.28M3.86 12h16.28M3.86 16.81h9.25",
        stroke: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-typescript": {
    name: "file-type-typescript",
    paths: [
      {
        d: "M3.68 6.73h7.21M7.26 6.73v10.54M20.05 8.11c-0.65-0.92-1.67-1.38-2.78-1.38-1.66 0-2.87 0.92-2.87 2.4 0 3.52 5.92 1.94 5.92 5.46 0 1.66-1.38 2.68-3.05 2.68-1.39 0-2.5-0.55-3.14-1.57",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-typescript-types": {
    name: "file-type-typescript-types",
    paths: [
      {
        d: "M6.55 7.91l-3.75 4.09 3.75 4.09M8.68 7.14h6.64M12 7.14v9.72M17.45 7.91l3.75 4.09-3.75 4.09",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-typescript-test": {
    name: "file-type-typescript-test",
    paths: [
      {
        d: "M9.59 5.39v4.62l-4.25 6.29a1.48 1.48 0 0 0 1.2 2.31h10.92a1.48 1.48 0 0 0 1.2-2.31l-4.25-6.29v-4.62M7.93 5.39h8.14",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-typescript-react": {
    name: "file-type-typescript-react",
    paths: [
      {
        d: "M2.8 12A9.2 3.53 0 1 0 21.2 12 9.2 3.53 0 1 0 2.8 12zM7.4 4.03A9.2 3.53 60 1 0 16.6 19.97 9.2 3.53 60 1 0 7.4 4.03zM16.6 4.03A3.53 9.2 30 1 0 7.4 19.97 3.53 9.2 30 1 0 16.6 4.03z",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        "stroke-width": "1.6",
      },
      {
        d: "M10.11 12a1.89 1.89 0 1 0 3.78 0 1.89 1.89 0 1 0-3.78 0z",
        fill: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        stroke: "none",
      },
    ],
  },
  "file-type-javascript": {
    name: "file-type-javascript",
    paths: [
      {
        d: "M10.15 6.73v7.4a3.15 3.15 0 0 1-5.73 1.75M19.31 8.11c-0.65-0.92-1.67-1.38-2.78-1.38-1.66 0-2.86 0.92-2.86 2.4 0 3.52 5.92 1.94 5.92 5.46 0 1.66-1.39 2.68-3.06 2.68-1.38 0-2.49-0.55-3.14-1.57",
        stroke: "var(--culmen-icon-file,light-dark(#8a6a00,#f2cf4a))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-javascript-test": {
    name: "file-type-javascript-test",
    paths: [
      {
        d: "M9.59 5.39v4.62l-4.25 6.29a1.48 1.48 0 0 0 1.2 2.31h10.92a1.48 1.48 0 0 0 1.2-2.31l-4.25-6.29v-4.62M7.93 5.39h8.14",
        stroke: "var(--culmen-icon-file,light-dark(#8a6a00,#f2cf4a))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-javascript-react": {
    name: "file-type-javascript-react",
    paths: [
      {
        d: "M2.8 12A9.2 3.53 0 1 0 21.2 12 9.2 3.53 0 1 0 2.8 12zM7.4 4.03A9.2 3.53 60 1 0 16.6 19.97 9.2 3.53 60 1 0 7.4 4.03zM16.6 4.03A3.53 9.2 30 1 0 7.4 19.97 3.53 9.2 30 1 0 16.6 4.03z",
        stroke: "var(--culmen-icon-file,light-dark(#0a6f8c,#5fd4f0))",
        "stroke-width": "1.6",
      },
      {
        d: "M10.11 12a1.89 1.89 0 1 0 3.78 0 1.89 1.89 0 1 0-3.78 0z",
        fill: "var(--culmen-icon-file,light-dark(#0a6f8c,#5fd4f0))",
        stroke: "none",
      },
    ],
  },
  "file-type-react-test": {
    name: "file-type-react-test",
    paths: [
      {
        d: "M9.59 5.39v4.62l-4.25 6.29a1.48 1.48 0 0 0 1.2 2.31h10.92a1.48 1.48 0 0 0 1.2-2.31l-4.25-6.29v-4.62M7.93 5.39h8.14",
        stroke: "var(--culmen-icon-file,light-dark(#0a6f8c,#5fd4f0))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-json": {
    name: "file-type-json",
    paths: [
      {
        d: "M8.86 5.99c-2.32 0-3.15 1.11-3.15 2.77v1.02c0 1.39-0.65 2.22-1.94 2.22 1.29 0 1.94 0.83 1.94 2.22v1.02c0 1.66 0.83 2.77 3.15 2.77M15.14 5.99c2.32 0 3.15 1.11 3.15 2.77v1.02c0 1.39 0.65 2.22 1.94 2.22-1.29 0-1.94 0.83-1.94 2.22v1.02c0 1.66-0.83 2.77-3.15 2.77",
        stroke: "var(--culmen-icon-file,light-dark(#8a5a00,#f0b75a))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-yaml": {
    name: "file-type-yaml",
    paths: [
      {
        d: "M4.92 6.17l3.7 5.37 3.7-5.37M8.62 11.54v5.18",
        stroke: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
        "stroke-width": "2.1",
      },
      {
        d: "M15.19 9.59a1.94 1.94 0 1 0 3.89 0 1.94 1.94 0 1 0-3.89 0zM15.19 15.88a1.94 1.94 0 1 0 3.89 0 1.94 1.94 0 1 0-3.89 0z",
        fill: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
        stroke: "none",
      },
    ],
  },
  "file-type-xml": {
    name: "file-type-xml",
    paths: [
      {
        d: "M6.55 7.53l-3.75 4.09 3.75 4.09M9.53 10.17l4.94 6.3M14.47 10.17l-4.94 6.3M17.45 7.53l3.75 4.09-3.75 4.09",
        stroke: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-markdown": {
    name: "file-type-markdown",
    paths: [
      {
        d: "M3.12 16.72v-9.25l4.07 4.62 4.07-4.62v9.25M17.92 7.1v9.62M14.96 13.76l2.96 3.14 2.96-3.14",
        stroke: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-readme": {
    name: "file-type-readme",
    paths: [
      {
        d: "M12 7.85c-2.22-1.66-5-2.22-8.14-2.03v10.36c3.15-0.19 5.92 0.37 8.14 2.03 2.22-1.66 5-2.22 8.14-2.03v-10.36c-3.15-0.19-5.92 0.37-8.14 2.03zM12 7.85v10.36",
        stroke: "var(--culmen-icon-file,light-dark(#0c6bb8,#6fc0ff))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-license": {
    name: "file-type-license",
    paths: [
      {
        d: "M4.6 12a7.4 7.4 0 1 0 14.8 0 7.4 7.4 0 1 0-14.8 0zM14.41 9.96a3.15 3.15 0 1 0 0 4.07",
        stroke: "var(--culmen-icon-file,light-dark(#7a5b2e,#dcb87c))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-changelog": {
    name: "file-type-changelog",
    paths: [
      {
        d: "M5.15 9.19a7.4 7.4 0 1 1-0.37 4.44M4.6 5.31v4.07h4.07M12 8.27v4.07l2.96 1.85",
        stroke: "var(--culmen-icon-file,light-dark(#4a7a12,#a9d65c))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-html": {
    name: "file-type-html",
    paths: [
      {
        d: "M7.19 7.56l-4.07 4.44 4.07 4.44M16.81 7.56l4.07 4.44-4.07 4.44M13.29 6.45l-2.59 11.1",
        stroke: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-css": {
    name: "file-type-css",
    paths: [
      {
        d: "M7.31 8.93a2.25 2.25 0 0 0-4.51 0.18v5.78a2.25 2.25 0 0 0 4.51 0.18M14.26 8.84a2.16 2.07 0 0 0-2.17-1.98c-1.35 0-2.16 0.99-2.16 2.34 0 3.07 4.33 2.44 4.33 5.6 0 1.44-0.91 2.34-2.17 2.34a2.16 2.07 0 0 1-2.16-1.98M21.2 8.84a2.16 2.07 0 0 0-2.16-1.98c-1.36 0-2.17 0.99-2.17 2.34 0 3.07 4.33 2.44 4.33 5.6 0 1.44-0.9 2.34-2.16 2.34a2.16 2.07 0 0 1-2.17-1.98",
        stroke: "var(--culmen-icon-file,light-dark(#6d3fc9,#b99cff))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-sass": {
    name: "file-type-sass",
    paths: [
      {
        d: "M10.01 8.11c-0.65-0.92-1.66-1.38-2.77-1.38-1.67 0-2.87 0.92-2.87 2.4 0 3.52 5.92 1.94 5.92 5.46 0 1.66-1.39 2.68-3.05 2.68-1.39 0-2.5-0.55-3.15-1.57M13.62 13.85a3.42 3.15 90 1 0 6.29 0 3.42 3.15 90 1 0-6.29 0zM19.89 10.43v6.84",
        stroke: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-tailwind": {
    name: "file-type-tailwind",
    paths: [
      {
        d: "M5.39 7.19v7.22a2.22 2.22 0 0 0 2.77 2.22M3.72 9.96h4.44M11.4 9.96l2.13 6.85 2.31-5.92 2.31 5.92 2.13-6.85",
        stroke: "var(--culmen-icon-file,light-dark(#0a6f8c,#5fd4f0))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-vue": {
    name: "file-type-vue",
    paths: [
      {
        d: "M3.54 6.73l3.88 10.54 3.89-10.54M14.54 10.43v3.7a3.15 2.96 90 0 0 5.92 0M20.46 10.43v6.84",
        stroke: "var(--culmen-icon-file,light-dark(#1f7a45,#74d69b))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-svelte": {
    name: "file-type-svelte",
    paths: [
      {
        d: "M10.19 8.11c-0.65-0.92-1.67-1.38-2.78-1.38-1.66 0-2.87 0.92-2.87 2.4 0 3.52 5.92 1.94 5.92 5.46 0 1.66-1.38 2.68-3.05 2.68-1.39 0-2.5-0.55-3.14-1.57M13.81 10.43l2.96 6.84 2.96-6.84",
        stroke: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-astro": {
    name: "file-type-astro",
    paths: [
      {
        d: "M4 17.27l3.88-10.54 3.89 10.54M5.39 13.94h4.99M19.82 11.35c-0.56-0.65-1.3-0.92-2.22-0.92-1.39 0-2.22 0.64-2.22 1.57 0 2.4 4.62 1.2 4.62 3.51 0 1.11-1.02 1.76-2.4 1.76-1.11 0-2.04-0.37-2.59-1.11",
        stroke: "var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-python": {
    name: "file-type-python",
    paths: [
      {
        d: "M4.04 16.16v-10.54h2.96a3.24 3.24 0 0 1 0 6.47h-2.96M13.48 8.67l3.24 6.47M19.95 8.67l-3.88 8.14c-0.56 1.11-1.2 1.57-2.31 1.57",
        stroke: "var(--culmen-icon-file,light-dark(#0c6bb8,#6fc0ff))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-notebook": {
    name: "file-type-notebook",
    paths: [
      {
        d: "M7.19 6.82h-2.78v10.36h2.78M16.81 6.82h2.78v10.36h-2.78",
        stroke: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
        "stroke-width": "2.1",
      },
      {
        d: "M9.78 12a2.22 2.22 0 1 0 4.44 0 2.22 2.22 0 1 0-4.44 0z",
        fill: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
        stroke: "none",
      },
    ],
  },
  "file-type-go": {
    name: "file-type-go",
    paths: [
      {
        d: "M10.57 8.95a4.07 4.07 0 0 0-3.15-2.22c-2.4 0-4.07 2.22-4.07 5.27s1.67 5.27 4.07 5.27 3.33-1.85 3.33-4.62h-2.77M13.99 13.85a3.42 3.33 90 1 0 6.66 0 3.42 3.33 90 1 0-6.66 0z",
        stroke: "var(--culmen-icon-file,light-dark(#0a6f8c,#5fd4f0))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-rust": {
    name: "file-type-rust",
    paths: [
      {
        d: "M4.65 17.27v-10.54h2.96a3.05 3.05 0 0 1 0 6.1h-2.96M7.77 12.83l3.33 4.44M19.17 11.35c-0.56-0.65-1.3-0.92-2.22-0.92-1.39 0-2.22 0.64-2.22 1.57 0 2.4 4.62 1.2 4.62 3.51 0 1.11-1.01 1.76-2.4 1.76-1.11 0-2.04-0.37-2.59-1.11",
        stroke: "var(--culmen-icon-file,light-dark(#a2431f,#f5a283))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-java": {
    name: "file-type-java",
    paths: [
      {
        d: "M4.41 9.32h11.11v5.18a4.81 4.81 0 0 1-4.81 4.81h-1.49a4.81 4.81 0 0 1-4.81-4.81zM15.52 10.61h1.29a2.78 2.78 0 0 1 0 5.55h-1.48M7.75 4.69v0.74M12.18 4.69v0.74",
        stroke: "var(--culmen-icon-file,light-dark(#a2431f,#f5a283))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-swift": {
    name: "file-type-swift",
    paths: [
      {
        d: "M8.72 8.12c-0.65-0.93-1.67-1.39-2.78-1.39-1.66 0-2.86 0.92-2.86 2.4 0 3.52 5.91 1.95 5.91 5.46 0 1.66-1.38 2.68-3.05 2.68-1.38 0-2.49-0.55-3.14-1.57M12.32 10.43l2.13 6.84 2.31-5.92 2.31 5.92 2.13-6.84",
        stroke: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-c": {
    name: "file-type-c",
    paths: [
      {
        d: "M15.61 8.95a4.07 4.07 0 0 0-3.15-2.22c-2.4 0-4.07 2.22-4.07 5.27s1.67 5.27 4.07 5.27c1.39 0 2.5-0.83 3.15-2.22",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-cpp": {
    name: "file-type-cpp",
    paths: [
      {
        d: "M11.21 8.95a4.07 4.07 0 0 0-3.14-2.22c-2.41 0-4.07 2.22-4.07 5.27s1.66 5.27 4.07 5.27c1.39 0 2.5-0.83 3.14-2.22M17.23 9.22v5.55M14.45 12h5.55",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-csharp": {
    name: "file-type-csharp",
    paths: [
      {
        d: "M10.3 8.95a4.07 4.07 0 0 0-3.15-2.22c-2.4 0-4.07 2.22-4.07 5.27s1.67 5.27 4.07 5.27c1.39 0 2.5-0.83 3.15-2.22M16.03 8.76l-1.11 6.48M19.55 8.76l-1.11 6.48M13.89 10.43h7.03M13.54 13.57h7.03",
        stroke: "var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-php": {
    name: "file-type-php",
    paths: [
      {
        d: "M9.64 7.56l-4.07 4.44 4.07 4.44M12.88 8.76c0.37-1.29 1.48-2.03 2.77-2.03 1.67 0 2.78 1.11 2.78 2.59 0 2.22-2.78 2.22-2.78 4.44M15.65 17.18v0.09",
        stroke: "var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-ruby": {
    name: "file-type-ruby",
    paths: [
      {
        d: "M7.75 5.8h8.51l3.88 4.63-8.14 7.77-8.14-7.77zM3.86 10.43h16.28",
        stroke: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-lua": {
    name: "file-type-lua",
    paths: [
      {
        d: "M4.65 6.73v10.54h5.55M13.43 10.43v3.7a3.15 2.96 90 0 0 5.92 0M19.35 10.43v6.84",
        stroke: "var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-dart": {
    name: "file-type-dart",
    paths: [
      {
        d: "M3.81 6.73h2.22a5.27 4.63 90 0 1 0 10.54h-2.22zM13.9 13.85a3.42 3.15 90 1 0 6.29 0 3.42 3.15 90 1 0-6.29 0zM20.19 10.43v6.84",
        stroke: "var(--culmen-icon-file,light-dark(#0f7a68,#62d6c1))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-elixir": {
    name: "file-type-elixir",
    paths: [
      {
        d: "M12 4.6c3.15 4.07 5.55 6.66 5.55 9.25a5.55 5.55 0 0 1-11.1 0c0-2.59 2.4-5.18 5.55-9.25z",
        stroke: "var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-haskell": {
    name: "file-type-haskell",
    paths: [
      {
        d: "M6.82 5.47c2.4-0.37 3.33 0.74 4.07 2.77l3.51 9.07c0.56 1.29 1.48 1.48 2.78 1.11M11.81 10.65l-4.99 7.95",
        stroke: "var(--culmen-icon-file,light-dark(#6d3fc9,#b99cff))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-scala": {
    name: "file-type-scala",
    paths: [
      {
        d: "M10.38 8.11c-0.65-0.92-1.66-1.38-2.77-1.38-1.67 0-2.87 0.92-2.87 2.4 0 3.52 5.92 1.94 5.92 5.46 0 1.66-1.39 2.68-3.05 2.68-1.39 0-2.5-0.55-3.15-1.57M19.54 11.72a3.15 3.15 0 0 0-2.41-1.29c-1.85 0-3.14 1.48-3.14 3.42s1.29 3.42 3.14 3.42a3.15 3.15 0 0 0 2.41-1.29",
        stroke: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-r": {
    name: "file-type-r",
    paths: [
      {
        d: "M8.76 17.27v-10.54h2.96a3.05 3.05 0 0 1 0 6.1h-2.96M11.91 12.83l3.33 4.44",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-julia": {
    name: "file-type-julia",
    paths: [
      {
        d: "M13.25 6.73v7.4a3.15 3.15 0 0 1-5.74 1.75M16.49 6.73v10.54",
        stroke: "var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-zig": {
    name: "file-type-zig",
    paths: [
      {
        d: "M8.67 6.73h6.66l-6.66 10.54h6.66",
        stroke: "var(--culmen-icon-file,light-dark(#8a5a00,#f0b75a))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-nix": {
    name: "file-type-nix",
    paths: [
      {
        d: "M12 4.97v14.06M5.89 8.49l12.21 7.03M18.11 8.49l-12.21 7.03",
        stroke: "var(--culmen-icon-file,light-dark(#0c6bb8,#6fc0ff))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-shell": {
    name: "file-type-shell",
    paths: [
      {
        d: "M4.88 6.91l4.99 5-4.99 4.99M13.57 17.09h5.55",
        stroke: "var(--culmen-icon-file,light-dark(#1f7a45,#74d69b))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-database": {
    name: "file-type-database",
    paths: [
      {
        d: "M4.78 7.75c0-1.67 3.24-2.87 7.22-2.87s7.21 1.2 7.21 2.87-3.23 2.86-7.21 2.86-7.22-1.2-7.22-2.86zM4.78 7.75v8.51c0 1.66 3.24 2.86 7.22 2.86s7.21-1.2 7.21-2.86v-8.51",
        stroke: "var(--culmen-icon-file,light-dark(#a83279,#f59ad0))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-graphql": {
    name: "file-type-graphql",
    paths: [
      {
        d: "M12 6.82l-6.29 10.36h12.58z",
        stroke: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
        "stroke-width": "2.1",
      },
      {
        d: "M9.41 6.82a2.59 2.59 0 1 0 5.18 0 2.59 2.59 0 1 0-5.18 0zM3.12 17.18a2.59 2.59 0 1 0 5.18 0 2.59 2.59 0 1 0-5.18 0zM15.7 17.18a2.59 2.59 0 1 0 5.18 0 2.59 2.59 0 1 0-5.18 0z",
        fill: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
        stroke: "none",
      },
    ],
  },
  "file-type-prisma": {
    name: "file-type-prisma",
    paths: [
      {
        d: "M5.43 17.27v-10.54h2.96a3.24 3.24 0 0 1 0 6.47h-2.96M14.87 10.43v6.84M14.87 13.57c0.18-2.03 1.66-3.14 3.7-2.96",
        stroke: "var(--culmen-icon-file,light-dark(#0f7a68,#62d6c1))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-http": {
    name: "file-type-http",
    paths: [
      {
        d: "M4.04 8.58h15.54M16.07 4.88l3.7 3.7-3.7 3.7M19.95 15.42h-15.54M7.93 11.72l-3.7 3.7 3.7 3.7",
        stroke: "var(--culmen-icon-file,light-dark(#1f7a45,#74d69b))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-settings": {
    name: "file-type-settings",
    paths: [
      {
        d: "M12 4.43C13.13 4.43 13.31 6.04 14.33 6.49 15.35 6.91 16.59 5.88 17.35 6.65 18.16 7.43 17.14 8.71 17.57 9.76 17.98 10.76 19.57 10.91 19.57 12 19.57 13.13 17.96 13.31 17.51 14.33 17.09 15.35 18.12 16.59 17.35 17.35 16.57 18.16 15.29 17.14 14.24 17.57 13.24 17.98 13.09 19.57 12 19.57 10.87 19.57 10.69 17.96 9.67 17.51 8.65 17.09 7.41 18.12 6.65 17.35 5.84 16.57 6.86 15.29 6.43 14.24 6.02 13.24 4.43 13.09 4.43 12 4.43 10.87 6.04 10.69 6.49 9.67 6.91 8.65 5.88 7.41 6.65 6.65 7.43 5.84 8.71 6.86 9.76 6.43 10.76 6.02 10.91 4.43 12 4.43z",
        stroke: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
        "stroke-width": "2.1",
      },
      {
        d: "M9.69 12a2.31 2.31 0 1 0 4.62 0 2.31 2.31 0 1 0-4.62 0z",
        fill: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
        stroke: "none",
      },
    ],
  },
  "file-type-config": {
    name: "file-type-config",
    paths: [
      {
        d: "M3.86 8.39h2.22M12.74 8.39h7.4M3.86 15.61h7.4M17.92 15.61h2.22",
        stroke: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
        "stroke-width": "2.1",
      },
      {
        d: "M6.63 8.39a2.78 2.78 0 1 0 5.55 0 2.78 2.78 0 1 0-5.55 0zM11.81 15.61a2.78 2.78 0 1 0 5.55 0 2.78 2.78 0 1 0-5.55 0z",
        fill: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
        stroke: "none",
      },
    ],
  },
  "file-type-lock": {
    name: "file-type-lock",
    paths: [
      {
        d: "M8.3 10.43v-1.85a3.7 3.7 0 0 1 7.4 0v1.85",
        stroke: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
        "stroke-width": "2.1",
      },
      {
        d: "M8.11 10.43h7.77a2.41 2.41 0 0 1 2.41 2.4v3.89a2.41 2.41 0 0 1-2.41 2.4h-7.77a2.41 2.41 0 0 1-2.4-2.4v-3.89a2.41 2.41 0 0 1 2.4-2.4z",
        fill: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
        stroke: "none",
      },
    ],
  },
  "file-type-key": {
    name: "file-type-key",
    paths: [
      {
        d: "M4.78 15.33a3.7 3.7 0 1 0 7.4 0 3.7 3.7 0 1 0-7.4 0zM11.17 12.65l8.04-7.68M15.88 8.11l3.15 3.15",
        stroke: "var(--culmen-icon-file,light-dark(#8a5a00,#f0b75a))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-certificate": {
    name: "file-type-certificate",
    paths: [
      {
        d: "M7.19 9.23a4.81 4.81 0 1 0 9.62 0 4.81 4.81 0 1 0-9.62 0zM9.22 13.85l-1.29 5.74 4.07-2.04 4.07 2.04-1.3-5.74",
        stroke: "var(--culmen-icon-file,light-dark(#1f7a45,#74d69b))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-log": {
    name: "file-type-log",
    paths: [
      {
        d: "M10.29 6.82h10.36M10.29 12h10.36M10.29 17.18h10.36",
        stroke: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
        "stroke-width": "2.1",
      },
      {
        d: "M3.35 6.82a1.76 1.76 0 1 0 3.52 0 1.76 1.76 0 1 0-3.52 0zM3.35 12a1.76 1.76 0 1 0 3.52 0 1.76 1.76 0 1 0-3.52 0zM3.35 17.18a1.76 1.76 0 1 0 3.52 0 1.76 1.76 0 1 0-3.52 0z",
        fill: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
        stroke: "none",
      },
    ],
  },
  "file-type-diff": {
    name: "file-type-diff",
    paths: [
      {
        d: "M12 5.34v8.14M7.93 9.41h8.14M7.93 18.66h8.14",
        stroke: "var(--culmen-icon-file,light-dark(#0f7a68,#62d6c1))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-git": {
    name: "file-type-git",
    paths: [
      {
        d: "M6.82 9.13v5.55M17.18 9.13c0 2.96-2.22 3.89-5.18 3.89h-2.22",
        stroke: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
        "stroke-width": "2.1",
      },
      {
        d: "M4.32 6.91a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0zM4.32 17.09a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0zM14.68 6.91a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0z",
        fill: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
        stroke: "none",
      },
    ],
  },
  "file-type-container": {
    name: "file-type-container",
    paths: [
      {
        d: "M4.6 12.65h2.59a1.11 1.11 0 0 1 1.11 1.11v2.59a1.11 1.11 0 0 1-1.11 1.11h-2.59a1.11 1.11 0 0 1-1.11-1.11v-2.59a1.11 1.11 0 0 1 1.11-1.11zM10.7 12.65h2.59a1.11 1.11 0 0 1 1.11 1.11v2.59a1.11 1.11 0 0 1-1.11 1.11h-2.59a1.11 1.11 0 0 1-1.11-1.11v-2.59a1.11 1.11 0 0 1 1.11-1.11zM16.81 12.65h2.59a1.11 1.11 0 0 1 1.11 1.11v2.59a1.11 1.11 0 0 1-1.11 1.11h-2.59a1.11 1.11 0 0 1-1.11-1.11v-2.59a1.11 1.11 0 0 1 1.11-1.11zM10.7 6.54h2.59a1.11 1.11 0 0 1 1.11 1.11v2.59a1.11 1.11 0 0 1-1.11 1.11h-2.59a1.11 1.11 0 0 1-1.11-1.11v-2.59a1.11 1.11 0 0 1 1.11-1.11z",
        fill: "var(--culmen-icon-file,light-dark(#0c6bb8,#6fc0ff))",
        stroke: "none",
      },
    ],
  },
  "file-type-kubernetes": {
    name: "file-type-kubernetes",
    paths: [
      {
        d: "M4.18 6.73v10.54M10.47 6.73l-6.29 6.47M6.59 10.98l4.07 6.29M14.36 9.23a2.5 2.5 0 1 0 4.99 0 2.5 2.5 0 1 0-4.99 0zM13.9 14.5a2.96 2.78 0 1 0 5.92 0 2.96 2.78 0 1 0-5.92 0z",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-terraform": {
    name: "file-type-terraform",
    paths: [
      {
        d: "M4.56 6.73h7.22M8.15 6.73v10.54M19.44 6.82c-1.85-0.37-3.15 0.55-3.15 2.77v7.68M15.02 10.98h4.07",
        stroke: "var(--culmen-icon-file,light-dark(#6d3fc9,#b99cff))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-node": {
    name: "file-type-node",
    paths: [
      {
        d: "M12 4.97l6.29 3.61v6.84l-6.29 3.61-6.29-3.61v-6.84z",
        stroke: "var(--culmen-icon-file,light-dark(#4a7a12,#a9d65c))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-package": {
    name: "file-type-package",
    paths: [
      {
        d: "M12 4.97l6.29 3.61v6.84l-6.29 3.61-6.29-3.61v-6.84zM5.71 8.58l6.29 3.61 6.29-3.61M12 12.18v6.85",
        stroke: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-vite": {
    name: "file-type-vite",
    paths: [
      {
        d: "M13.85 4.79l-7.59 8.32h5.55l-1.66 6.1 7.58-8.32h-5.55z",
        stroke: "var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-vitest": {
    name: "file-type-vitest",
    paths: [
      {
        d: "M4.97 12.37l4.62 4.62 9.44-9.99",
        stroke: "var(--culmen-icon-file,light-dark(#4a7a12,#a9d65c))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-lint": {
    name: "file-type-lint",
    paths: [
      {
        d: "M3.12 7.28h17.76M3.12 16.72l2.96-2.78 2.96 2.78 2.96-2.78 2.96 2.78 2.96-2.78 2.96 2.78",
        stroke: "var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-format": {
    name: "file-type-format",
    paths: [
      {
        d: "M3.86 6.82h8.51M18.29 6.82h1.85M3.86 12h2.96M12.74 12h7.4M3.86 17.18h10.73",
        stroke: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-storybook": {
    name: "file-type-storybook",
    paths: [
      {
        d: "M12 3.75l3.07 3.07-3.07 3.08-3.07-3.08zM12 14.1l3.07 3.08-3.07 3.07-3.07-3.07zM6.82 8.93l3.08 3.07-3.08 3.07-3.07-3.07zM17.18 8.93l3.07 3.07-3.07 3.07-3.08-3.07z",
        fill: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
        stroke: "none",
      },
    ],
  },
  "file-type-design": {
    name: "file-type-design",
    paths: [
      {
        d: "M4.42 9.6a4.63 4.63 0 1 0 9.25 0 4.63 4.63 0 1 0-9.25 0zM16.25 9.6h1.67a1.67 1.67 0 0 1 1.66 1.66v6.11a1.67 1.67 0 0 1-1.66 1.66h-6.11a1.67 1.67 0 0 1-1.66-1.66v-0.56",
        stroke: "var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-image": {
    name: "file-type-image",
    paths: [
      {
        d: "M3.67 18.34l5-6.48 3.88 4.44 2.22-2.4 5.55 4.44",
        stroke: "var(--culmen-icon-file,light-dark(#0f7a68,#62d6c1))",
        "stroke-width": "2.1",
      },
      {
        d: "M14.68 7.79a2.13 2.13 0 1 0 4.26 0 2.13 2.13 0 1 0-4.26 0z",
        fill: "var(--culmen-icon-file,light-dark(#0f7a68,#62d6c1))",
        stroke: "none",
      },
    ],
  },
  "file-type-vector": {
    name: "file-type-vector",
    paths: [
      {
        d: "M5.34 15.79c0-5.18 2.96-8.51 6.66-8.51s6.66 3.33 6.66 8.51",
        stroke: "var(--culmen-icon-file,light-dark(#8a5a00,#f0b75a))",
        "stroke-width": "2.1",
      },
      {
        d: "M4.04 14.68h2.59a0.74 0.74 0 0 1 0.74 0.74v2.59a0.74 0.74 0 0 1-0.74 0.74h-2.59a0.74 0.74 0 0 1-0.74-0.74v-2.59a0.74 0.74 0 0 1 0.74-0.74zM17.36 14.68h2.59a0.74 0.74 0 0 1 0.74 0.74v2.59a0.74 0.74 0 0 1-0.74 0.74h-2.59a0.74 0.74 0 0 1-0.74-0.74v-2.59a0.74 0.74 0 0 1 0.74-0.74zM10.7 5.25h2.59a0.74 0.74 0 0 1 0.74 0.74v2.59a0.74 0.74 0 0 1-0.74 0.74h-2.59a0.74 0.74 0 0 1-0.74-0.74v-2.59a0.74 0.74 0 0 1 0.74-0.74z",
        fill: "var(--culmen-icon-file,light-dark(#8a5a00,#f0b75a))",
        stroke: "none",
      },
    ],
  },
  "file-type-font": {
    name: "file-type-font",
    paths: [
      {
        d: "M3.35 17.27l3.89-10.54 3.88 10.54M4.72 13.94h5M14.36 13.85a3.42 3.15 90 1 0 6.29 0 3.42 3.15 90 1 0-6.29 0zM20.65 10.43v6.84",
        stroke: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-audio": {
    name: "file-type-audio",
    paths: [
      {
        d: "M10.06 16.07v-9.25l8.32-1.66v9.06",
        stroke: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
        "stroke-width": "2.1",
      },
      {
        d: "M5.25 16.26a2.59 2.59 0 1 0 5.18 0 2.59 2.59 0 1 0-5.18 0zM13.57 14.59a2.59 2.59 0 1 0 5.18 0 2.59 2.59 0 1 0-5.18 0z",
        fill: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
        stroke: "none",
      },
    ],
  },
  "file-type-video": {
    name: "file-type-video",
    paths: [
      {
        d: "M6.53 7a1.48 1.48 0 0 1 2.22-1.29l7.96 4.99a1.48 1.48 0 0 1 0 2.59l-7.96 5a1.48 1.48 0 0 1-2.22-1.3z",
        fill: "var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff))",
        stroke: "none",
      },
    ],
  },
  "file-type-pdf": {
    name: "file-type-pdf",
    paths: [
      {
        d: "M2.8 17.14v-10.28h1.62a2.89 2.89 0 0 1 0 5.77h-1.62M9.93 6.86h1.44a3.97 3.25 90 0 1 3.25 3.97v2.34a3.97 3.25 90 0 1-3.25 3.97h-1.44zM21.2 6.86h-3.97v10.28M17.23 12h3.25",
        stroke: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-word": {
    name: "file-type-word",
    paths: [
      {
        d: "M5.89 6.73l2.87 10.54 3.24-8.51 3.24 8.51 2.86-10.54",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-presentation": {
    name: "file-type-presentation",
    paths: [
      {
        d: "M10.71 6.45a6.48 6.48 0 1 0 6.47 6.47h-6.47zM15.33 4.6a5.55 5.55 0 0 1 4.44 4.44h-4.44z",
        stroke: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-spreadsheet": {
    name: "file-type-spreadsheet",
    paths: [
      {
        d: "M6.08 5.9h11.84a2.22 2.22 0 0 1 2.22 2.22v7.77a2.22 2.22 0 0 1-2.22 2.22h-11.84a2.22 2.22 0 0 1-2.22-2.22v-7.77a2.22 2.22 0 0 1 2.22-2.22zM3.86 12h16.28M12 5.9v12.21",
        stroke: "var(--culmen-icon-file,light-dark(#1f7a45,#74d69b))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-archive": {
    name: "file-type-archive",
    paths: [
      {
        d: "M5.15 5.53h13.69a1.11 1.11 0 0 1 1.11 1.11v2.22a1.11 1.11 0 0 1-1.11 1.11h-13.69a1.11 1.11 0 0 1-1.11-1.11v-2.22a1.11 1.11 0 0 1 1.11-1.11zM5.71 9.97v6.29a2.22 2.22 0 0 0 2.22 2.22h8.14a2.22 2.22 0 0 0 2.22-2.22v-6.29M10.15 14.04h3.7",
        stroke: "var(--culmen-icon-file,light-dark(#7a5b2e,#dcb87c))",
        "stroke-width": "2.1",
      },
    ],
  },
  "file-type-other-line": {
    name: "file-type-other-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
      },
    ],
  },
  "file-type-document-line": {
    name: "file-type-document-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
      },
      {
        d: "M7.6 11.4h8.8M7.6 14h8.8M7.6 16.6h5",
        stroke: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-typescript-line": {
    name: "file-type-typescript-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
      },
      {
        d: "M7.48 11.15h3.9M9.42 11.15v5.7M16.33 11.9c-0.35-0.5-0.9-0.75-1.5-0.75-0.9 0-1.55 0.5-1.55 1.3 0 1.9 3.2 1.05 3.2 2.95 0 0.9-0.75 1.45-1.65 1.45-0.75 0-1.35-0.3-1.7-0.85",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-typescript-types-line": {
    name: "file-type-typescript-types-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
      },
      {
        d: "M8.8 11.6l-2.2 2.4 2.2 2.4M10.05 11.15h3.9M12 11.15v5.7M15.2 11.6l2.2 2.4-2.2 2.4",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-typescript-test-line": {
    name: "file-type-typescript-test-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
      },
      {
        d: "M10.7 10.6v2.5l-2.3 3.4a0.8 0.8 0 0 0 0.65 1.25h5.9a0.8 0.8 0 0 0 0.65-1.25l-2.3-3.4v-2.5M9.8 10.6h4.4",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-typescript-react-line": {
    name: "file-type-typescript-react-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
      },
      {
        d: "M6.4 14A5.6 2.15 0 1 0 17.6 14 5.6 2.15 0 1 0 6.4 14zM9.2 9.15A5.6 2.15 60 1 0 14.8 18.85 5.6 2.15 60 1 0 9.2 9.15zM14.8 9.15A5.6 2.15 120 1 0 9.2 18.85 5.6 2.15 120 1 0 14.8 9.15z",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        "stroke-width": "1.1",
      },
      {
        d: "M10.85 14a1.15 1.15 0 1 0 2.3 0 1.15 1.15 0 1 0 -2.3 0z",
        fill: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        stroke: "none",
      },
    ],
  },
  "file-type-javascript-line": {
    name: "file-type-javascript-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#8a6a00,#f2cf4a)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#8a6a00,#f2cf4a))",
      },
      {
        d: "M10.98 11.15v4a1.7 1.7 0 0 1-3.1 0.95M15.93 11.9c-0.35-0.5-0.9-0.75-1.5-0.75-0.9 0-1.55 0.5-1.55 1.3 0 1.9 3.2 1.05 3.2 2.95 0 0.9-0.75 1.45-1.65 1.45-0.75 0-1.35-0.3-1.7-0.85",
        stroke: "var(--culmen-icon-file,light-dark(#8a6a00,#f2cf4a))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-javascript-test-line": {
    name: "file-type-javascript-test-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#8a6a00,#f2cf4a)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#8a6a00,#f2cf4a))",
      },
      {
        d: "M10.7 10.6v2.5l-2.3 3.4a0.8 0.8 0 0 0 0.65 1.25h5.9a0.8 0.8 0 0 0 0.65-1.25l-2.3-3.4v-2.5M9.8 10.6h4.4",
        stroke: "var(--culmen-icon-file,light-dark(#8a6a00,#f2cf4a))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-javascript-react-line": {
    name: "file-type-javascript-react-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#0a6f8c,#5fd4f0)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#0a6f8c,#5fd4f0))",
      },
      {
        d: "M6.4 14A5.6 2.15 0 1 0 17.6 14 5.6 2.15 0 1 0 6.4 14zM9.2 9.15A5.6 2.15 60 1 0 14.8 18.85 5.6 2.15 60 1 0 9.2 9.15zM14.8 9.15A5.6 2.15 120 1 0 9.2 18.85 5.6 2.15 120 1 0 14.8 9.15z",
        stroke: "var(--culmen-icon-file,light-dark(#0a6f8c,#5fd4f0))",
        "stroke-width": "1.1",
      },
      {
        d: "M10.85 14a1.15 1.15 0 1 0 2.3 0 1.15 1.15 0 1 0 -2.3 0z",
        fill: "var(--culmen-icon-file,light-dark(#0a6f8c,#5fd4f0))",
        stroke: "none",
      },
    ],
  },
  "file-type-react-test-line": {
    name: "file-type-react-test-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#0a6f8c,#5fd4f0)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#0a6f8c,#5fd4f0))",
      },
      {
        d: "M10.7 10.6v2.5l-2.3 3.4a0.8 0.8 0 0 0 0.65 1.25h5.9a0.8 0.8 0 0 0 0.65-1.25l-2.3-3.4v-2.5M9.8 10.6h4.4",
        stroke: "var(--culmen-icon-file,light-dark(#0a6f8c,#5fd4f0))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-json-line": {
    name: "file-type-json-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#8a5a00,#f0b75a)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#8a5a00,#f0b75a))",
      },
      {
        d: "M10.3 10.75c-1.25 0-1.7 0.6-1.7 1.5v0.55c0 0.75-0.35 1.2-1.05 1.2 0.7 0 1.05 0.45 1.05 1.2v0.55c0 0.9 0.45 1.5 1.7 1.5M13.7 10.75c1.25 0 1.7 0.6 1.7 1.5v0.55c0 0.75 0.35 1.2 1.05 1.2-0.7 0-1.05 0.45-1.05 1.2v0.55c0 0.9-0.45 1.5-1.7 1.5",
        stroke: "var(--culmen-icon-file,light-dark(#8a5a00,#f0b75a))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-yaml-line": {
    name: "file-type-yaml-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#c5221f,#ff8f87)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
      },
      {
        d: "M8.4 11.15l2 2.9 2-2.9M10.4 14.05v2.8",
        stroke: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
        "stroke-width": "1.55",
      },
      {
        d: "M13.95 13a1.05 1.05 0 1 0 2.1 0 1.05 1.05 0 1 0 -2.1 0zM13.95 16.4a1.05 1.05 0 1 0 2.1 0 1.05 1.05 0 1 0 -2.1 0z",
        fill: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
        stroke: "none",
      },
    ],
  },
  "file-type-xml-line": {
    name: "file-type-xml-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#c2410c,#ff9a66)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
      },
      {
        d: "M8.8 11.6l-2.2 2.4 2.2 2.4M10.55 13.15l2.9 3.7M13.45 13.15l-2.9 3.7M15.2 11.6l2.2 2.4-2.2 2.4",
        stroke: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-markdown-line": {
    name: "file-type-markdown-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
      },
      {
        d: "M7.2 16.6v-5l2.2 2.5 2.2-2.5v5M15.2 11.4v5.2M13.6 15l1.6 1.7 1.6-1.7",
        stroke: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-readme-line": {
    name: "file-type-readme-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#0c6bb8,#6fc0ff)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#0c6bb8,#6fc0ff))",
      },
      {
        d: "M12 12.1c-1.2-0.9-2.7-1.2-4.4-1.1v5.6c1.7-0.1 3.2 0.2 4.4 1.1 1.2-0.9 2.7-1.2 4.4-1.1v-5.6c-1.7-0.1-3.2 0.2-4.4 1.1zM12 12.1v5.6",
        stroke: "var(--culmen-icon-file,light-dark(#0c6bb8,#6fc0ff))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-license-line": {
    name: "file-type-license-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#7a5b2e,#dcb87c)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#7a5b2e,#dcb87c))",
      },
      {
        d: "M8 14a4 4 0 1 0 8 0 4 4 0 1 0-8 0zM13.3 12.9a1.7 1.7 0 1 0 0 2.2",
        stroke: "var(--culmen-icon-file,light-dark(#7a5b2e,#dcb87c))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-changelog-line": {
    name: "file-type-changelog-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#4a7a12,#a9d65c)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#4a7a12,#a9d65c))",
      },
      {
        d: "M8.3 12.5a4 4 0 1 1-0.2 2.4M8 10.4v2.2h2.2M12 12v2.2l1.6 1",
        stroke: "var(--culmen-icon-file,light-dark(#4a7a12,#a9d65c))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-html-line": {
    name: "file-type-html-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#c2410c,#ff9a66)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
      },
      {
        d: "M9.4 11.6l-2.2 2.4 2.2 2.4M14.6 11.6l2.2 2.4-2.2 2.4M12.7 11l-1.4 6",
        stroke: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-css-line": {
    name: "file-type-css-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#6d3fc9,#b99cff)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#6d3fc9,#b99cff))",
      },
      {
        d: "M9.4 12.3a1.25 1.25 0 0 0-2.5 0.1v3.2a1.25 1.25 0 0 0 2.5 0.1M13.25 12.25a1.2 1.15 0 0 0-1.2-1.1c-0.75 0-1.2 0.55-1.2 1.3 0 1.7 2.4 1.35 2.4 3.1 0 0.8-0.5 1.3-1.2 1.3a1.2 1.15 0 0 1-1.2-1.1M17.1 12.25a1.2 1.15 0 0 0-1.2-1.1c-0.75 0-1.2 0.55-1.2 1.3 0 1.7 2.4 1.35 2.4 3.1 0 0.8-0.5 1.3-1.2 1.3a1.2 1.15 0 0 1-1.2-1.1",
        stroke: "var(--culmen-icon-file,light-dark(#6d3fc9,#b99cff))",
        "stroke-width": "1.1",
      },
    ],
  },
  "file-type-sass-line": {
    name: "file-type-sass-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#b0316a,#ff94c0)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
      },
      {
        d: "M10.93 11.9c-0.35-0.5-0.9-0.75-1.5-0.75-0.9 0-1.55 0.5-1.55 1.3 0 1.9 3.2 1.05 3.2 2.95 0 0.9-0.75 1.45-1.65 1.45-0.75 0-1.35-0.3-1.7-0.85M12.88 15a1.7 1.85 0 1 0 3.4 0 1.7 1.85 0 1 0-3.4 0zM16.27 13.15v3.7",
        stroke: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-tailwind-line": {
    name: "file-type-tailwind-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#0a6f8c,#5fd4f0)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#0a6f8c,#5fd4f0))",
      },
      {
        d: "M8.43 11.65v3.9a1.2 1.2 0 0 0 1.5 1.2M7.53 13.15h2.4M11.68 13.15l1.15 3.7 1.25-3.2 1.25 3.2 1.15-3.7",
        stroke: "var(--culmen-icon-file,light-dark(#0a6f8c,#5fd4f0))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-vue-line": {
    name: "file-type-vue-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#1f7a45,#74d69b)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#1f7a45,#74d69b))",
      },
      {
        d: "M7.43 11.15l2.1 5.7 2.1-5.7M13.38 13.15v2a1.6 1.7 0 0 0 3.2 0M16.58 13.15v3.7",
        stroke: "var(--culmen-icon-file,light-dark(#1f7a45,#74d69b))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-svelte-line": {
    name: "file-type-svelte-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#c2410c,#ff9a66)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
      },
      {
        d: "M11.02 11.9c-0.35-0.5-0.9-0.75-1.5-0.75-0.9 0-1.55 0.5-1.55 1.3 0 1.9 3.2 1.05 3.2 2.95 0 0.9-0.75 1.45-1.65 1.45-0.75 0-1.35-0.3-1.7-0.85M12.98 13.15l1.6 3.7 1.6-3.7",
        stroke: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-astro-line": {
    name: "file-type-astro-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff))",
      },
      {
        d: "M7.63 16.85l2.1-5.7 2.1 5.7M8.38 15.05h2.7M16.18 13.65c-0.3-0.35-0.7-0.5-1.2-0.5-0.75 0-1.2 0.35-1.2 0.85 0 1.3 2.5 0.65 2.5 1.9 0 0.6-0.55 0.95-1.3 0.95-0.6 0-1.1-0.2-1.4-0.6",
        stroke: "var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-python-line": {
    name: "file-type-python-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#0c6bb8,#6fc0ff)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#0c6bb8,#6fc0ff))",
      },
      {
        d: "M7.7 16.85v-5.7h1.6a1.75 1.75 0 0 1 0 3.5h-1.6M12.8 12.8l1.75 3.5M16.3 12.8l-2.1 4.4c-0.3 0.6-0.65 0.85-1.25 0.85",
        stroke: "var(--culmen-icon-file,light-dark(#0c6bb8,#6fc0ff))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-notebook-line": {
    name: "file-type-notebook-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#c2410c,#ff9a66)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
      },
      {
        d: "M9.4 11.2h-1.5v5.6h1.5M14.6 11.2h1.5v5.6h-1.5",
        stroke: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
        "stroke-width": "1.55",
      },
      {
        d: "M10.8 14a1.2 1.2 0 1 0 2.4 0 1.2 1.2 0 1 0 -2.4 0z",
        fill: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
        stroke: "none",
      },
    ],
  },
  "file-type-go-line": {
    name: "file-type-go-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#0a6f8c,#5fd4f0)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#0a6f8c,#5fd4f0))",
      },
      {
        d: "M11.23 12.35a2.2 2.2 0 0 0-1.7-1.2c-1.3 0-2.2 1.2-2.2 2.85s0.9 2.85 2.2 2.85 1.8-1 1.8-2.5h-1.5M13.08 15a1.8 1.85 0 1 0 3.6 0 1.8 1.85 0 1 0-3.6 0z",
        stroke: "var(--culmen-icon-file,light-dark(#0a6f8c,#5fd4f0))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-rust-line": {
    name: "file-type-rust-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#a2431f,#f5a283)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#a2431f,#f5a283))",
      },
      {
        d: "M7.98 16.85v-5.7h1.6a1.65 1.65 0 0 1 0 3.3h-1.6M9.67 14.45l1.8 2.4M15.83 13.65c-0.3-0.35-0.7-0.5-1.2-0.5-0.75 0-1.2 0.35-1.2 0.85 0 1.3 2.5 0.65 2.5 1.9 0 0.6-0.55 0.95-1.3 0.95-0.6 0-1.1-0.2-1.4-0.6",
        stroke: "var(--culmen-icon-file,light-dark(#a2431f,#f5a283))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-java-line": {
    name: "file-type-java-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#a2431f,#f5a283)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#a2431f,#f5a283))",
      },
      {
        d: "M8 12.4h6v2.8a2.6 2.6 0 0 1-2.6 2.6h-0.8a2.6 2.6 0 0 1-2.6-2.6zM14 13.1h0.7a1.5 1.5 0 0 1 0 3h-0.8M9.8 9.9v0.4M12.2 9.9v0.4",
        stroke: "var(--culmen-icon-file,light-dark(#a2431f,#f5a283))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-swift-line": {
    name: "file-type-swift-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#c2410c,#ff9a66)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
      },
      {
        d: "M10.23 11.9c-0.35-0.5-0.9-0.75-1.5-0.75-0.9 0-1.55 0.5-1.55 1.3 0 1.9 3.2 1.05 3.2 2.95 0 0.9-0.75 1.45-1.65 1.45-0.75 0-1.35-0.3-1.7-0.85M12.18 13.15l1.15 3.7 1.25-3.2 1.25 3.2 1.15-3.7",
        stroke: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-c-line": {
    name: "file-type-c-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
      },
      {
        d: "M13.95 12.35a2.2 2.2 0 0 0-1.7-1.2c-1.3 0-2.2 1.2-2.2 2.85s0.9 2.85 2.2 2.85c0.75 0 1.35-0.45 1.7-1.2",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-cpp-line": {
    name: "file-type-cpp-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
      },
      {
        d: "M11.58 12.35a2.2 2.2 0 0 0-1.7-1.2c-1.3 0-2.2 1.2-2.2 2.85s0.9 2.85 2.2 2.85c0.75 0 1.35-0.45 1.7-1.2M14.83 12.5v3M13.33 14h3",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-csharp-line": {
    name: "file-type-csharp-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff))",
      },
      {
        d: "M11.08 12.35a2.2 2.2 0 0 0-1.7-1.2c-1.3 0-2.2 1.2-2.2 2.85s0.9 2.85 2.2 2.85c0.75 0 1.35-0.45 1.7-1.2M14.18 12.25l-0.6 3.5M16.08 12.25l-0.6 3.5M13.02 13.15h3.8M12.83 14.85h3.8",
        stroke: "var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-php-line": {
    name: "file-type-php-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff))",
      },
      {
        d: "M10.73 11.6l-2.2 2.4 2.2 2.4M12.48 12.25c0.2-0.7 0.8-1.1 1.5-1.1 0.9 0 1.5 0.6 1.5 1.4 0 1.2-1.5 1.2-1.5 2.4M13.98 16.8v0.05",
        stroke: "var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-ruby-line": {
    name: "file-type-ruby-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#c5221f,#ff8f87)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
      },
      {
        d: "M9.7 11h4.6l2.1 2.5-4.4 4.2-4.4-4.2zM7.6 13.5h8.8",
        stroke: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-lua-line": {
    name: "file-type-lua-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff))",
      },
      {
        d: "M8.03 11.15v5.7h3M12.78 13.15v2a1.6 1.7 0 0 0 3.2 0M15.98 13.15v3.7",
        stroke: "var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-dart-line": {
    name: "file-type-dart-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#0f7a68,#62d6c1)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#0f7a68,#62d6c1))",
      },
      {
        d: "M7.58 11.15h1.2a2.5 2.85 0 0 1 0 5.7h-1.2zM13.03 15a1.7 1.85 0 1 0 3.4 0 1.7 1.85 0 1 0-3.4 0zM16.43 13.15v3.7",
        stroke: "var(--culmen-icon-file,light-dark(#0f7a68,#62d6c1))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-elixir-line": {
    name: "file-type-elixir-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff))",
      },
      {
        d: "M12 10.2c1.7 2.2 3 3.6 3 5a3 3 0 0 1-6 0c0-1.4 1.3-2.8 3-5z",
        stroke: "var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-haskell-line": {
    name: "file-type-haskell-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#6d3fc9,#b99cff)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#6d3fc9,#b99cff))",
      },
      {
        d: "M9.2 10.6c1.3-0.2 1.8 0.4 2.2 1.5l1.9 4.9c0.3 0.7 0.8 0.8 1.5 0.6M11.9 13.4l-2.7 4.3",
        stroke: "var(--culmen-icon-file,light-dark(#6d3fc9,#b99cff))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-scala-line": {
    name: "file-type-scala-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#c5221f,#ff8f87)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
      },
      {
        d: "M11.13 11.9c-0.35-0.5-0.9-0.75-1.5-0.75-0.9 0-1.55 0.5-1.55 1.3 0 1.9 3.2 1.05 3.2 2.95 0 0.9-0.75 1.45-1.65 1.45-0.75 0-1.35-0.3-1.7-0.85M16.08 13.85a1.7 1.7 0 0 0-1.3-0.7c-1 0-1.7 0.8-1.7 1.85s0.7 1.85 1.7 1.85a1.7 1.7 0 0 0 1.3-0.7",
        stroke: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-r-line": {
    name: "file-type-r-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
      },
      {
        d: "M10.25 16.85v-5.7h1.6a1.65 1.65 0 0 1 0 3.3h-1.6M11.95 14.45l1.8 2.4",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-julia-line": {
    name: "file-type-julia-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff))",
      },
      {
        d: "M12.63 11.15v4a1.7 1.7 0 0 1-3.1 0.95M14.38 11.15v5.7",
        stroke: "var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-zig-line": {
    name: "file-type-zig-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#8a5a00,#f0b75a)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#8a5a00,#f0b75a))",
      },
      {
        d: "M10.2 11.15h3.6l-3.6 5.7h3.6",
        stroke: "var(--culmen-icon-file,light-dark(#8a5a00,#f0b75a))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-nix-line": {
    name: "file-type-nix-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#0c6bb8,#6fc0ff)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#0c6bb8,#6fc0ff))",
      },
      {
        d: "M12 10.2v7.6M8.7 12.1l6.6 3.8M15.3 12.1l-6.6 3.8",
        stroke: "var(--culmen-icon-file,light-dark(#0c6bb8,#6fc0ff))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-shell-line": {
    name: "file-type-shell-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#1f7a45,#74d69b)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#1f7a45,#74d69b))",
      },
      {
        d: "M8.2 11.3l2.7 2.7-2.7 2.7M12.9 16.8h3",
        stroke: "var(--culmen-icon-file,light-dark(#1f7a45,#74d69b))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-database-line": {
    name: "file-type-database-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#a83279,#f59ad0)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#a83279,#f59ad0))",
      },
      {
        d: "M8.1 11.7c0-0.9 1.75-1.55 3.9-1.55s3.9 0.65 3.9 1.55-1.75 1.55-3.9 1.55-3.9-0.65-3.9-1.55zM8.1 11.7v4.6c0 0.9 1.75 1.55 3.9 1.55s3.9-0.65 3.9-1.55v-4.6",
        stroke: "var(--culmen-icon-file,light-dark(#a83279,#f59ad0))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-graphql-line": {
    name: "file-type-graphql-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#b0316a,#ff94c0)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
      },
      {
        d: "M12 11.2l-3.4 5.6h6.8z",
        stroke: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
        "stroke-width": "1.55",
      },
      {
        d: "M10.6 11.2a1.4 1.4 0 1 0 2.8 0 1.4 1.4 0 1 0 -2.8 0zM7.199999999999999 16.8a1.4 1.4 0 1 0 2.8 0 1.4 1.4 0 1 0 -2.8 0zM14 16.8a1.4 1.4 0 1 0 2.8 0 1.4 1.4 0 1 0 -2.8 0z",
        fill: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
        stroke: "none",
      },
    ],
  },
  "file-type-prisma-line": {
    name: "file-type-prisma-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#0f7a68,#62d6c1)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#0f7a68,#62d6c1))",
      },
      {
        d: "M8.45 16.85v-5.7h1.6a1.75 1.75 0 0 1 0 3.5h-1.6M13.55 13.15v3.7M13.55 14.85c0.1-1.1 0.9-1.7 2-1.6",
        stroke: "var(--culmen-icon-file,light-dark(#0f7a68,#62d6c1))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-http-line": {
    name: "file-type-http-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#1f7a45,#74d69b)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#1f7a45,#74d69b))",
      },
      {
        d: "M7.7 12.3h8.4M14.2 10.3l2 2-2 2M16.3 16h-8.4M9.8 14l-2 2 2 2",
        stroke: "var(--culmen-icon-file,light-dark(#1f7a45,#74d69b))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-settings-line": {
    name: "file-type-settings-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
      },
      {
        d: "M12 9.91C12.61 9.91 12.71 10.78 13.26 11.02 13.81 11.25 14.48 10.69 14.89 11.11 15.33 11.53 14.78 12.22 15.01 12.79 15.23 13.33 16.09 13.41 16.09 14 16.09 14.61 15.22 14.71 14.98 15.26 14.75 15.81 15.31 16.48 14.89 16.89 14.47 17.33 13.78 16.78 13.21 17.01 12.67 17.23 12.59 18.09 12 18.09 11.39 18.09 11.29 17.22 10.74 16.98 10.19 16.75 9.52 17.31 9.11 16.89 8.67 16.47 9.22 15.78 8.99 15.21 8.77 14.67 7.91 14.59 7.91 14 7.91 13.39 8.78 13.29 9.02 12.74 9.25 12.19 8.69 11.52 9.11 11.11 9.53 10.67 10.22 11.22 10.79 10.99 11.33 10.77 11.41 9.91 12 9.91z",
        stroke: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
        "stroke-width": "1.55",
      },
      {
        d: "M10.75 14a1.25 1.25 0 1 0 2.5 0 1.25 1.25 0 1 0 -2.5 0z",
        fill: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
        stroke: "none",
      },
    ],
  },
  "file-type-config-line": {
    name: "file-type-config-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
      },
      {
        d: "M7.6 12.1h1.2M12.4 12.1h4M7.6 16h4M15.2 16h1.2",
        stroke: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
        "stroke-width": "1.55",
      },
      {
        d: "M9.1 12.1a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0 -3 0zM11.9 16a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0 -3 0z",
        fill: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
        stroke: "none",
      },
    ],
  },
  "file-type-lock-line": {
    name: "file-type-lock-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
      },
      {
        d: "M10 13v-1a2 2 0 0 1 4 0v1",
        stroke: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
        "stroke-width": "1.55",
      },
      {
        d: "M9.9 13h4.199999999999999a1.3 1.3 0 0 1 1.3 1.3v2.1a1.3 1.3 0 0 1 -1.3 1.3h-4.199999999999999a1.3 1.3 0 0 1 -1.3 -1.3v-2.1a1.3 1.3 0 0 1 1.3 -1.3z",
        fill: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
        stroke: "none",
      },
    ],
  },
  "file-type-key-line": {
    name: "file-type-key-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#8a5a00,#f0b75a)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#8a5a00,#f0b75a))",
      },
      {
        d: "M7.6 15.8a2 2 0 1 0 4 0 2 2 0 1 0 -4 0zM11.05 14.35l4.35-4.15M13.6 11.9l1.7 1.7",
        stroke: "var(--culmen-icon-file,light-dark(#8a5a00,#f0b75a))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-certificate-line": {
    name: "file-type-certificate-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#1f7a45,#74d69b)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#1f7a45,#74d69b))",
      },
      {
        d: "M9.4 12.6a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0zM10.5 15.1l-0.7 3.1 2.2-1.1 2.2 1.1-0.7-3.1",
        stroke: "var(--culmen-icon-file,light-dark(#1f7a45,#74d69b))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-log-line": {
    name: "file-type-log-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
      },
      {
        d: "M10.8 11.2h5.6M10.8 14h5.6M10.8 16.8h5.6",
        stroke: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
        "stroke-width": "1.55",
      },
      {
        d: "M7.05 11.2a0.95 0.95 0 1 0 1.9 0 0.95 0.95 0 1 0 -1.9 0zM7.05 14a0.95 0.95 0 1 0 1.9 0 0.95 0.95 0 1 0 -1.9 0zM7.05 16.8a0.95 0.95 0 1 0 1.9 0 0.95 0.95 0 1 0 -1.9 0z",
        fill: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
        stroke: "none",
      },
    ],
  },
  "file-type-diff-line": {
    name: "file-type-diff-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#0f7a68,#62d6c1)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#0f7a68,#62d6c1))",
      },
      {
        d: "M12 10.2v4.4M9.8 12.4h4.4M9.8 17.4h4.4",
        stroke: "var(--culmen-icon-file,light-dark(#0f7a68,#62d6c1))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-git-line": {
    name: "file-type-git-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#c2410c,#ff9a66)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
      },
      {
        d: "M9.2 12.6v3M14.8 12.6c0 1.6-1.2 2.1-2.8 2.1h-1.2",
        stroke: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
        "stroke-width": "1.55",
      },
      {
        d: "M7.85 11.4a1.35 1.35 0 1 0 2.7 0 1.35 1.35 0 1 0 -2.7 0zM7.85 16.9a1.35 1.35 0 1 0 2.7 0 1.35 1.35 0 1 0 -2.7 0zM13.450000000000001 11.4a1.35 1.35 0 1 0 2.7 0 1.35 1.35 0 1 0 -2.7 0z",
        fill: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
        stroke: "none",
      },
    ],
  },
  "file-type-container-line": {
    name: "file-type-container-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#0c6bb8,#6fc0ff)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#0c6bb8,#6fc0ff))",
      },
      {
        d: "M8 14.3h1.4000000000000001a0.6 0.6 0 0 1 0.6 0.6v1.4000000000000001a0.6 0.6 0 0 1 -0.6 0.6h-1.4000000000000001a0.6 0.6 0 0 1 -0.6 -0.6v-1.4000000000000001a0.6 0.6 0 0 1 0.6 -0.6zM11.299999999999999 14.3h1.4000000000000001a0.6 0.6 0 0 1 0.6 0.6v1.4000000000000001a0.6 0.6 0 0 1 -0.6 0.6h-1.4000000000000001a0.6 0.6 0 0 1 -0.6 -0.6v-1.4000000000000001a0.6 0.6 0 0 1 0.6 -0.6zM14.6 14.3h1.4000000000000001a0.6 0.6 0 0 1 0.6 0.6v1.4000000000000001a0.6 0.6 0 0 1 -0.6 0.6h-1.4000000000000001a0.6 0.6 0 0 1 -0.6 -0.6v-1.4000000000000001a0.6 0.6 0 0 1 0.6 -0.6zM11.299999999999999 11h1.4000000000000001a0.6 0.6 0 0 1 0.6 0.6v1.4000000000000001a0.6 0.6 0 0 1 -0.6 0.6h-1.4000000000000001a0.6 0.6 0 0 1 -0.6 -0.6v-1.4000000000000001a0.6 0.6 0 0 1 0.6 -0.6z",
        fill: "var(--culmen-icon-file,light-dark(#0c6bb8,#6fc0ff))",
        stroke: "none",
      },
    ],
  },
  "file-type-kubernetes-line": {
    name: "file-type-kubernetes-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
      },
      {
        d: "M7.78 11.15v5.7M11.18 11.15l-3.4 3.5M9.08 13.45l2.2 3.4M13.28 12.5a1.35 1.35 0 1 0 2.7 0 1.35 1.35 0 1 0-2.7 0zM13.03 15.35a1.6 1.5 0 1 0 3.2 0 1.6 1.5 0 1 0-3.2 0z",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-terraform-line": {
    name: "file-type-terraform-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#6d3fc9,#b99cff)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#6d3fc9,#b99cff))",
      },
      {
        d: "M7.98 11.15h3.9M9.92 11.15v5.7M16.02 11.2c-1-0.2-1.7 0.3-1.7 1.5v4.15M13.63 13.45h2.2",
        stroke: "var(--culmen-icon-file,light-dark(#6d3fc9,#b99cff))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-node-line": {
    name: "file-type-node-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#4a7a12,#a9d65c)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#4a7a12,#a9d65c))",
      },
      {
        d: "M12 10.2l3.4 1.95v3.7l-3.4 1.95-3.4-1.95v-3.7z",
        stroke: "var(--culmen-icon-file,light-dark(#4a7a12,#a9d65c))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-package-line": {
    name: "file-type-package-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#c5221f,#ff8f87)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
      },
      {
        d: "M12 10.2l3.4 1.95v3.7l-3.4 1.95-3.4-1.95v-3.7zM8.6 12.15l3.4 1.95 3.4-1.95M12 14.1v3.7",
        stroke: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-vite-line": {
    name: "file-type-vite-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff))",
      },
      {
        d: "M13 10.2l-4.1 4.5h3l-0.9 3.3 4.1-4.5h-3z",
        stroke: "var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-vitest-line": {
    name: "file-type-vitest-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#4a7a12,#a9d65c)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#4a7a12,#a9d65c))",
      },
      {
        d: "M8.2 14.3l2.5 2.5 5.1-5.4",
        stroke: "var(--culmen-icon-file,light-dark(#4a7a12,#a9d65c))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-lint-line": {
    name: "file-type-lint-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff))",
      },
      {
        d: "M7.2 11.4h9.6M7.2 16.5l1.6-1.5 1.6 1.5 1.6-1.5 1.6 1.5 1.6-1.5 1.6 1.5",
        stroke: "var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-format-line": {
    name: "file-type-format-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#b0316a,#ff94c0)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
      },
      {
        d: "M7.6 11.2h4.6M15.4 11.2h1M7.6 14h1.6M12.4 14h4M7.6 16.8h5.8",
        stroke: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-storybook-line": {
    name: "file-type-storybook-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#b0316a,#ff94c0)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
      },
      {
        d: "M12 8.9l1.9 1.9-1.9 1.9-1.9-1.9zM12 15.3l1.9 1.9-1.9 1.9-1.9-1.9zM8.8 12.1l1.9 1.9-1.9 1.9-1.9-1.9zM15.2 12.1l1.9 1.9-1.9 1.9-1.9-1.9z",
        fill: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
        stroke: "none",
      },
    ],
  },
  "file-type-design-line": {
    name: "file-type-design-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff))",
      },
      {
        d: "M7.800000000000001 12.7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0 -5 0zM14.2 12.7h0.9a0.9 0.9 0 0 1 0.9 0.9v3.3a0.9 0.9 0 0 1-0.9 0.9h-3.3a0.9 0.9 0 0 1-0.9-0.9v-0.3",
        stroke: "var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-image-line": {
    name: "file-type-image-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#0f7a68,#62d6c1)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#0f7a68,#62d6c1))",
      },
      {
        d: "M7.5 17.1l2.7-3.5 2.1 2.4 1.2-1.3 3 2.4",
        stroke: "var(--culmen-icon-file,light-dark(#0f7a68,#62d6c1))",
        "stroke-width": "1.55",
      },
      {
        d: "M13.45 11.4a1.15 1.15 0 1 0 2.3 0 1.15 1.15 0 1 0 -2.3 0z",
        fill: "var(--culmen-icon-file,light-dark(#0f7a68,#62d6c1))",
        stroke: "none",
      },
    ],
  },
  "file-type-vector-line": {
    name: "file-type-vector-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#8a5a00,#f0b75a)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#8a5a00,#f0b75a))",
      },
      {
        d: "M8.4 16c0-2.8 1.6-4.6 3.6-4.6s3.6 1.8 3.6 4.6",
        stroke: "var(--culmen-icon-file,light-dark(#8a5a00,#f0b75a))",
        "stroke-width": "1.55",
      },
      {
        d: "M7.7 15.4h1.4000000000000001a0.4 0.4 0 0 1 0.4 0.4v1.4000000000000001a0.4 0.4 0 0 1 -0.4 0.4h-1.4000000000000001a0.4 0.4 0 0 1 -0.4 -0.4v-1.4000000000000001a0.4 0.4 0 0 1 0.4 -0.4zM14.9 15.4h1.4000000000000001a0.4 0.4 0 0 1 0.4 0.4v1.4000000000000001a0.4 0.4 0 0 1 -0.4 0.4h-1.4000000000000001a0.4 0.4 0 0 1 -0.4 -0.4v-1.4000000000000001a0.4 0.4 0 0 1 0.4 -0.4zM11.3 10.3h1.4000000000000001a0.4 0.4 0 0 1 0.4 0.4v1.4000000000000001a0.4 0.4 0 0 1 -0.4 0.4h-1.4000000000000001a0.4 0.4 0 0 1 -0.4 -0.4v-1.4000000000000001a0.4 0.4 0 0 1 0.4 -0.4z",
        fill: "var(--culmen-icon-file,light-dark(#8a5a00,#f0b75a))",
        stroke: "none",
      },
    ],
  },
  "file-type-font-line": {
    name: "file-type-font-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#c5221f,#ff8f87)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
      },
      {
        d: "M7.33 16.85l2.1-5.7 2.1 5.7M8.07 15.05h2.7M13.28 15a1.7 1.85 0 1 0 3.4 0 1.7 1.85 0 1 0-3.4 0zM16.68 13.15v3.7",
        stroke: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-audio-line": {
    name: "file-type-audio-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#b0316a,#ff94c0)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
      },
      {
        d: "M10.6 16.3v-5l4.5-0.9v4.9",
        stroke: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
        "stroke-width": "1.55",
      },
      {
        d: "M8 16.4a1.4 1.4 0 1 0 2.8 0 1.4 1.4 0 1 0 -2.8 0zM12.5 15.5a1.4 1.4 0 1 0 2.8 0 1.4 1.4 0 1 0 -2.8 0z",
        fill: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
        stroke: "none",
      },
    ],
  },
  "file-type-video-line": {
    name: "file-type-video-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff))",
      },
      {
        d: "M9.9 11.3a0.8 0.8 0 0 1 1.2-0.7l4.3 2.7a0.8 0.8 0 0 1 0 1.4l-4.3 2.7a0.8 0.8 0 0 1-1.2-0.7z",
        fill: "var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff))",
        stroke: "none",
      },
    ],
  },
  "file-type-pdf-line": {
    name: "file-type-pdf-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#c5221f,#ff8f87)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
      },
      {
        d: "M6.9 16.85v-5.7h0.9a1.6 1.6 0 0 1 0 3.2h-0.9M10.85 11.15h0.8a1.8 2.2 0 0 1 1.8 2.2v1.3a1.8 2.2 0 0 1-1.8 2.2h-0.8zM17.1 11.15h-2.2v5.7M14.9 14h1.8",
        stroke: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
        "stroke-width": "1.1",
      },
    ],
  },
  "file-type-word-line": {
    name: "file-type-word-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
      },
      {
        d: "M8.7 11.15l1.55 5.7 1.75-4.6 1.75 4.6 1.55-5.7",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-presentation-line": {
    name: "file-type-presentation-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#c2410c,#ff9a66)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
      },
      {
        d: "M11.2 11.1a3.5 3.5 0 1 0 3.5 3.5h-3.5zM13.7 10.1a3 3 0 0 1 2.4 2.4h-2.4z",
        stroke: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-spreadsheet-line": {
    name: "file-type-spreadsheet-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#1f7a45,#74d69b)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#1f7a45,#74d69b))",
      },
      {
        d: "M8.799999999999999 10.9h6.4a1.2 1.2 0 0 1 1.2 1.2v4.199999999999999a1.2 1.2 0 0 1 -1.2 1.2h-6.4a1.2 1.2 0 0 1 -1.2 -1.2v-4.199999999999999a1.2 1.2 0 0 1 1.2 -1.2zM7.6 14.2h8.8M12 10.9v6.6",
        stroke: "var(--culmen-icon-file,light-dark(#1f7a45,#74d69b))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-archive-line": {
    name: "file-type-archive-line",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "color-mix(in oklab,var(--culmen-icon-file,light-dark(#7a5b2e,#dcb87c)) 14%,transparent)",
        stroke: "var(--culmen-icon-file,light-dark(#7a5b2e,#dcb87c))",
      },
      {
        d: "M8.3 10.6h7.3999999999999995a0.6 0.6 0 0 1 0.6 0.6v1.2a0.6 0.6 0 0 1 -0.6 0.6h-7.3999999999999995a0.6 0.6 0 0 1 -0.6 -0.6v-1.2a0.6 0.6 0 0 1 0.6 -0.6zM8.6 13v3.4a1.2 1.2 0 0 0 1.2 1.2h4.4a1.2 1.2 0 0 0 1.2-1.2v-3.4M11 15.2h2",
        stroke: "var(--culmen-icon-file,light-dark(#7a5b2e,#dcb87c))",
        "stroke-width": "1.55",
      },
    ],
  },
  "file-type-other-filled": {
    name: "file-type-other-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
        stroke: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
      },
    ],
  },
  "file-type-document-filled": {
    name: "file-type-document-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
        stroke: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
      },
      {
        d: "M7.6 11.4h8.8M7.6 14h8.8M7.6 16.6h5",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-typescript-filled": {
    name: "file-type-typescript-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
      },
      {
        d: "M7.48 11.15h3.9M9.42 11.15v5.7M16.33 11.9c-0.35-0.5-0.9-0.75-1.5-0.75-0.9 0-1.55 0.5-1.55 1.3 0 1.9 3.2 1.05 3.2 2.95 0 0.9-0.75 1.45-1.65 1.45-0.75 0-1.35-0.3-1.7-0.85",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-typescript-types-filled": {
    name: "file-type-typescript-types-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
      },
      {
        d: "M8.8 11.6l-2.2 2.4 2.2 2.4M10.05 11.15h3.9M12 11.15v5.7M15.2 11.6l2.2 2.4-2.2 2.4",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-typescript-test-filled": {
    name: "file-type-typescript-test-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
      },
      {
        d: "M10.7 10.6v2.5l-2.3 3.4a0.8 0.8 0 0 0 0.65 1.25h5.9a0.8 0.8 0 0 0 0.65-1.25l-2.3-3.4v-2.5M9.8 10.6h4.4",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-typescript-react-filled": {
    name: "file-type-typescript-react-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
      },
      {
        d: "M6.4 14A5.6 2.15 0 1 0 17.6 14 5.6 2.15 0 1 0 6.4 14zM9.2 9.15A5.6 2.15 60 1 0 14.8 18.85 5.6 2.15 60 1 0 9.2 9.15zM14.8 9.15A5.6 2.15 120 1 0 9.2 18.85 5.6 2.15 120 1 0 14.8 9.15z",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.15",
      },
      {
        d: "M10.85 14a1.15 1.15 0 1 0 2.3 0 1.15 1.15 0 1 0 -2.3 0z",
        fill: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        stroke: "none",
      },
    ],
  },
  "file-type-javascript-filled": {
    name: "file-type-javascript-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#8a6a00,#f2cf4a))",
        stroke: "var(--culmen-icon-file,light-dark(#8a6a00,#f2cf4a))",
      },
      {
        d: "M10.98 11.15v4a1.7 1.7 0 0 1-3.1 0.95M15.93 11.9c-0.35-0.5-0.9-0.75-1.5-0.75-0.9 0-1.55 0.5-1.55 1.3 0 1.9 3.2 1.05 3.2 2.95 0 0.9-0.75 1.45-1.65 1.45-0.75 0-1.35-0.3-1.7-0.85",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-javascript-test-filled": {
    name: "file-type-javascript-test-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#8a6a00,#f2cf4a))",
        stroke: "var(--culmen-icon-file,light-dark(#8a6a00,#f2cf4a))",
      },
      {
        d: "M10.7 10.6v2.5l-2.3 3.4a0.8 0.8 0 0 0 0.65 1.25h5.9a0.8 0.8 0 0 0 0.65-1.25l-2.3-3.4v-2.5M9.8 10.6h4.4",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-javascript-react-filled": {
    name: "file-type-javascript-react-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#0a6f8c,#5fd4f0))",
        stroke: "var(--culmen-icon-file,light-dark(#0a6f8c,#5fd4f0))",
      },
      {
        d: "M6.4 14A5.6 2.15 0 1 0 17.6 14 5.6 2.15 0 1 0 6.4 14zM9.2 9.15A5.6 2.15 60 1 0 14.8 18.85 5.6 2.15 60 1 0 9.2 9.15zM14.8 9.15A5.6 2.15 120 1 0 9.2 18.85 5.6 2.15 120 1 0 14.8 9.15z",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.15",
      },
      {
        d: "M10.85 14a1.15 1.15 0 1 0 2.3 0 1.15 1.15 0 1 0 -2.3 0z",
        fill: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        stroke: "none",
      },
    ],
  },
  "file-type-react-test-filled": {
    name: "file-type-react-test-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#0a6f8c,#5fd4f0))",
        stroke: "var(--culmen-icon-file,light-dark(#0a6f8c,#5fd4f0))",
      },
      {
        d: "M10.7 10.6v2.5l-2.3 3.4a0.8 0.8 0 0 0 0.65 1.25h5.9a0.8 0.8 0 0 0 0.65-1.25l-2.3-3.4v-2.5M9.8 10.6h4.4",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-json-filled": {
    name: "file-type-json-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#8a5a00,#f0b75a))",
        stroke: "var(--culmen-icon-file,light-dark(#8a5a00,#f0b75a))",
      },
      {
        d: "M10.3 10.75c-1.25 0-1.7 0.6-1.7 1.5v0.55c0 0.75-0.35 1.2-1.05 1.2 0.7 0 1.05 0.45 1.05 1.2v0.55c0 0.9 0.45 1.5 1.7 1.5M13.7 10.75c1.25 0 1.7 0.6 1.7 1.5v0.55c0 0.75 0.35 1.2 1.05 1.2-0.7 0-1.05 0.45-1.05 1.2v0.55c0 0.9-0.45 1.5-1.7 1.5",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-yaml-filled": {
    name: "file-type-yaml-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
        stroke: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
      },
      {
        d: "M8.4 11.15l2 2.9 2-2.9M10.4 14.05v2.8",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
      {
        d: "M13.95 13a1.05 1.05 0 1 0 2.1 0 1.05 1.05 0 1 0 -2.1 0zM13.95 16.4a1.05 1.05 0 1 0 2.1 0 1.05 1.05 0 1 0 -2.1 0z",
        fill: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        stroke: "none",
      },
    ],
  },
  "file-type-xml-filled": {
    name: "file-type-xml-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
        stroke: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
      },
      {
        d: "M8.8 11.6l-2.2 2.4 2.2 2.4M10.55 13.15l2.9 3.7M13.45 13.15l-2.9 3.7M15.2 11.6l2.2 2.4-2.2 2.4",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-markdown-filled": {
    name: "file-type-markdown-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
        stroke: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
      },
      {
        d: "M7.2 16.6v-5l2.2 2.5 2.2-2.5v5M15.2 11.4v5.2M13.6 15l1.6 1.7 1.6-1.7",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-readme-filled": {
    name: "file-type-readme-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#0c6bb8,#6fc0ff))",
        stroke: "var(--culmen-icon-file,light-dark(#0c6bb8,#6fc0ff))",
      },
      {
        d: "M12 12.1c-1.2-0.9-2.7-1.2-4.4-1.1v5.6c1.7-0.1 3.2 0.2 4.4 1.1 1.2-0.9 2.7-1.2 4.4-1.1v-5.6c-1.7-0.1-3.2 0.2-4.4 1.1zM12 12.1v5.6",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-license-filled": {
    name: "file-type-license-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#7a5b2e,#dcb87c))",
        stroke: "var(--culmen-icon-file,light-dark(#7a5b2e,#dcb87c))",
      },
      {
        d: "M8 14a4 4 0 1 0 8 0 4 4 0 1 0-8 0zM13.3 12.9a1.7 1.7 0 1 0 0 2.2",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-changelog-filled": {
    name: "file-type-changelog-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#4a7a12,#a9d65c))",
        stroke: "var(--culmen-icon-file,light-dark(#4a7a12,#a9d65c))",
      },
      {
        d: "M8.3 12.5a4 4 0 1 1-0.2 2.4M8 10.4v2.2h2.2M12 12v2.2l1.6 1",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-html-filled": {
    name: "file-type-html-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
        stroke: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
      },
      {
        d: "M9.4 11.6l-2.2 2.4 2.2 2.4M14.6 11.6l2.2 2.4-2.2 2.4M12.7 11l-1.4 6",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-css-filled": {
    name: "file-type-css-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#6d3fc9,#b99cff))",
        stroke: "var(--culmen-icon-file,light-dark(#6d3fc9,#b99cff))",
      },
      {
        d: "M9.4 12.3a1.25 1.25 0 0 0-2.5 0.1v3.2a1.25 1.25 0 0 0 2.5 0.1M13.25 12.25a1.2 1.15 0 0 0-1.2-1.1c-0.75 0-1.2 0.55-1.2 1.3 0 1.7 2.4 1.35 2.4 3.1 0 0.8-0.5 1.3-1.2 1.3a1.2 1.15 0 0 1-1.2-1.1M17.1 12.25a1.2 1.15 0 0 0-1.2-1.1c-0.75 0-1.2 0.55-1.2 1.3 0 1.7 2.4 1.35 2.4 3.1 0 0.8-0.5 1.3-1.2 1.3a1.2 1.15 0 0 1-1.2-1.1",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.15",
      },
    ],
  },
  "file-type-sass-filled": {
    name: "file-type-sass-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
        stroke: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
      },
      {
        d: "M10.93 11.9c-0.35-0.5-0.9-0.75-1.5-0.75-0.9 0-1.55 0.5-1.55 1.3 0 1.9 3.2 1.05 3.2 2.95 0 0.9-0.75 1.45-1.65 1.45-0.75 0-1.35-0.3-1.7-0.85M12.88 15a1.7 1.85 0 1 0 3.4 0 1.7 1.85 0 1 0-3.4 0zM16.27 13.15v3.7",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-tailwind-filled": {
    name: "file-type-tailwind-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#0a6f8c,#5fd4f0))",
        stroke: "var(--culmen-icon-file,light-dark(#0a6f8c,#5fd4f0))",
      },
      {
        d: "M8.43 11.65v3.9a1.2 1.2 0 0 0 1.5 1.2M7.53 13.15h2.4M11.68 13.15l1.15 3.7 1.25-3.2 1.25 3.2 1.15-3.7",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-vue-filled": {
    name: "file-type-vue-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#1f7a45,#74d69b))",
        stroke: "var(--culmen-icon-file,light-dark(#1f7a45,#74d69b))",
      },
      {
        d: "M7.43 11.15l2.1 5.7 2.1-5.7M13.38 13.15v2a1.6 1.7 0 0 0 3.2 0M16.58 13.15v3.7",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-svelte-filled": {
    name: "file-type-svelte-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
        stroke: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
      },
      {
        d: "M11.02 11.9c-0.35-0.5-0.9-0.75-1.5-0.75-0.9 0-1.55 0.5-1.55 1.3 0 1.9 3.2 1.05 3.2 2.95 0 0.9-0.75 1.45-1.65 1.45-0.75 0-1.35-0.3-1.7-0.85M12.98 13.15l1.6 3.7 1.6-3.7",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-astro-filled": {
    name: "file-type-astro-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff))",
        stroke: "var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff))",
      },
      {
        d: "M7.63 16.85l2.1-5.7 2.1 5.7M8.38 15.05h2.7M16.18 13.65c-0.3-0.35-0.7-0.5-1.2-0.5-0.75 0-1.2 0.35-1.2 0.85 0 1.3 2.5 0.65 2.5 1.9 0 0.6-0.55 0.95-1.3 0.95-0.6 0-1.1-0.2-1.4-0.6",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-python-filled": {
    name: "file-type-python-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#0c6bb8,#6fc0ff))",
        stroke: "var(--culmen-icon-file,light-dark(#0c6bb8,#6fc0ff))",
      },
      {
        d: "M7.7 16.85v-5.7h1.6a1.75 1.75 0 0 1 0 3.5h-1.6M12.8 12.8l1.75 3.5M16.3 12.8l-2.1 4.4c-0.3 0.6-0.65 0.85-1.25 0.85",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-notebook-filled": {
    name: "file-type-notebook-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
        stroke: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
      },
      {
        d: "M9.4 11.2h-1.5v5.6h1.5M14.6 11.2h1.5v5.6h-1.5",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
      {
        d: "M10.8 14a1.2 1.2 0 1 0 2.4 0 1.2 1.2 0 1 0 -2.4 0z",
        fill: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        stroke: "none",
      },
    ],
  },
  "file-type-go-filled": {
    name: "file-type-go-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#0a6f8c,#5fd4f0))",
        stroke: "var(--culmen-icon-file,light-dark(#0a6f8c,#5fd4f0))",
      },
      {
        d: "M11.23 12.35a2.2 2.2 0 0 0-1.7-1.2c-1.3 0-2.2 1.2-2.2 2.85s0.9 2.85 2.2 2.85 1.8-1 1.8-2.5h-1.5M13.08 15a1.8 1.85 0 1 0 3.6 0 1.8 1.85 0 1 0-3.6 0z",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-rust-filled": {
    name: "file-type-rust-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#a2431f,#f5a283))",
        stroke: "var(--culmen-icon-file,light-dark(#a2431f,#f5a283))",
      },
      {
        d: "M7.98 16.85v-5.7h1.6a1.65 1.65 0 0 1 0 3.3h-1.6M9.67 14.45l1.8 2.4M15.83 13.65c-0.3-0.35-0.7-0.5-1.2-0.5-0.75 0-1.2 0.35-1.2 0.85 0 1.3 2.5 0.65 2.5 1.9 0 0.6-0.55 0.95-1.3 0.95-0.6 0-1.1-0.2-1.4-0.6",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-java-filled": {
    name: "file-type-java-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#a2431f,#f5a283))",
        stroke: "var(--culmen-icon-file,light-dark(#a2431f,#f5a283))",
      },
      {
        d: "M8 12.4h6v2.8a2.6 2.6 0 0 1-2.6 2.6h-0.8a2.6 2.6 0 0 1-2.6-2.6zM14 13.1h0.7a1.5 1.5 0 0 1 0 3h-0.8M9.8 9.9v0.4M12.2 9.9v0.4",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-swift-filled": {
    name: "file-type-swift-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
        stroke: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
      },
      {
        d: "M10.23 11.9c-0.35-0.5-0.9-0.75-1.5-0.75-0.9 0-1.55 0.5-1.55 1.3 0 1.9 3.2 1.05 3.2 2.95 0 0.9-0.75 1.45-1.65 1.45-0.75 0-1.35-0.3-1.7-0.85M12.18 13.15l1.15 3.7 1.25-3.2 1.25 3.2 1.15-3.7",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-c-filled": {
    name: "file-type-c-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
      },
      {
        d: "M13.95 12.35a2.2 2.2 0 0 0-1.7-1.2c-1.3 0-2.2 1.2-2.2 2.85s0.9 2.85 2.2 2.85c0.75 0 1.35-0.45 1.7-1.2",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-cpp-filled": {
    name: "file-type-cpp-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
      },
      {
        d: "M11.58 12.35a2.2 2.2 0 0 0-1.7-1.2c-1.3 0-2.2 1.2-2.2 2.85s0.9 2.85 2.2 2.85c0.75 0 1.35-0.45 1.7-1.2M14.83 12.5v3M13.33 14h3",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-csharp-filled": {
    name: "file-type-csharp-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff))",
        stroke: "var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff))",
      },
      {
        d: "M11.08 12.35a2.2 2.2 0 0 0-1.7-1.2c-1.3 0-2.2 1.2-2.2 2.85s0.9 2.85 2.2 2.85c0.75 0 1.35-0.45 1.7-1.2M14.18 12.25l-0.6 3.5M16.08 12.25l-0.6 3.5M13.02 13.15h3.8M12.83 14.85h3.8",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-php-filled": {
    name: "file-type-php-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff))",
        stroke: "var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff))",
      },
      {
        d: "M10.73 11.6l-2.2 2.4 2.2 2.4M12.48 12.25c0.2-0.7 0.8-1.1 1.5-1.1 0.9 0 1.5 0.6 1.5 1.4 0 1.2-1.5 1.2-1.5 2.4M13.98 16.8v0.05",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-ruby-filled": {
    name: "file-type-ruby-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
        stroke: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
      },
      {
        d: "M9.7 11h4.6l2.1 2.5-4.4 4.2-4.4-4.2zM7.6 13.5h8.8",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-lua-filled": {
    name: "file-type-lua-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff))",
        stroke: "var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff))",
      },
      {
        d: "M8.03 11.15v5.7h3M12.78 13.15v2a1.6 1.7 0 0 0 3.2 0M15.98 13.15v3.7",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-dart-filled": {
    name: "file-type-dart-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#0f7a68,#62d6c1))",
        stroke: "var(--culmen-icon-file,light-dark(#0f7a68,#62d6c1))",
      },
      {
        d: "M7.58 11.15h1.2a2.5 2.85 0 0 1 0 5.7h-1.2zM13.03 15a1.7 1.85 0 1 0 3.4 0 1.7 1.85 0 1 0-3.4 0zM16.43 13.15v3.7",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-elixir-filled": {
    name: "file-type-elixir-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff))",
        stroke: "var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff))",
      },
      {
        d: "M12 10.2c1.7 2.2 3 3.6 3 5a3 3 0 0 1-6 0c0-1.4 1.3-2.8 3-5z",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-haskell-filled": {
    name: "file-type-haskell-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#6d3fc9,#b99cff))",
        stroke: "var(--culmen-icon-file,light-dark(#6d3fc9,#b99cff))",
      },
      {
        d: "M9.2 10.6c1.3-0.2 1.8 0.4 2.2 1.5l1.9 4.9c0.3 0.7 0.8 0.8 1.5 0.6M11.9 13.4l-2.7 4.3",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-scala-filled": {
    name: "file-type-scala-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
        stroke: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
      },
      {
        d: "M11.13 11.9c-0.35-0.5-0.9-0.75-1.5-0.75-0.9 0-1.55 0.5-1.55 1.3 0 1.9 3.2 1.05 3.2 2.95 0 0.9-0.75 1.45-1.65 1.45-0.75 0-1.35-0.3-1.7-0.85M16.08 13.85a1.7 1.7 0 0 0-1.3-0.7c-1 0-1.7 0.8-1.7 1.85s0.7 1.85 1.7 1.85a1.7 1.7 0 0 0 1.3-0.7",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-r-filled": {
    name: "file-type-r-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
      },
      {
        d: "M10.25 16.85v-5.7h1.6a1.65 1.65 0 0 1 0 3.3h-1.6M11.95 14.45l1.8 2.4",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-julia-filled": {
    name: "file-type-julia-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff))",
        stroke: "var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff))",
      },
      {
        d: "M12.63 11.15v4a1.7 1.7 0 0 1-3.1 0.95M14.38 11.15v5.7",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-zig-filled": {
    name: "file-type-zig-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#8a5a00,#f0b75a))",
        stroke: "var(--culmen-icon-file,light-dark(#8a5a00,#f0b75a))",
      },
      {
        d: "M10.2 11.15h3.6l-3.6 5.7h3.6",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-nix-filled": {
    name: "file-type-nix-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#0c6bb8,#6fc0ff))",
        stroke: "var(--culmen-icon-file,light-dark(#0c6bb8,#6fc0ff))",
      },
      {
        d: "M12 10.2v7.6M8.7 12.1l6.6 3.8M15.3 12.1l-6.6 3.8",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-shell-filled": {
    name: "file-type-shell-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#1f7a45,#74d69b))",
        stroke: "var(--culmen-icon-file,light-dark(#1f7a45,#74d69b))",
      },
      {
        d: "M8.2 11.3l2.7 2.7-2.7 2.7M12.9 16.8h3",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-database-filled": {
    name: "file-type-database-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#a83279,#f59ad0))",
        stroke: "var(--culmen-icon-file,light-dark(#a83279,#f59ad0))",
      },
      {
        d: "M8.1 11.7c0-0.9 1.75-1.55 3.9-1.55s3.9 0.65 3.9 1.55-1.75 1.55-3.9 1.55-3.9-0.65-3.9-1.55zM8.1 11.7v4.6c0 0.9 1.75 1.55 3.9 1.55s3.9-0.65 3.9-1.55v-4.6",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-graphql-filled": {
    name: "file-type-graphql-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
        stroke: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
      },
      {
        d: "M12 11.2l-3.4 5.6h6.8z",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
      {
        d: "M10.6 11.2a1.4 1.4 0 1 0 2.8 0 1.4 1.4 0 1 0 -2.8 0zM7.199999999999999 16.8a1.4 1.4 0 1 0 2.8 0 1.4 1.4 0 1 0 -2.8 0zM14 16.8a1.4 1.4 0 1 0 2.8 0 1.4 1.4 0 1 0 -2.8 0z",
        fill: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        stroke: "none",
      },
    ],
  },
  "file-type-prisma-filled": {
    name: "file-type-prisma-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#0f7a68,#62d6c1))",
        stroke: "var(--culmen-icon-file,light-dark(#0f7a68,#62d6c1))",
      },
      {
        d: "M8.45 16.85v-5.7h1.6a1.75 1.75 0 0 1 0 3.5h-1.6M13.55 13.15v3.7M13.55 14.85c0.1-1.1 0.9-1.7 2-1.6",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-http-filled": {
    name: "file-type-http-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#1f7a45,#74d69b))",
        stroke: "var(--culmen-icon-file,light-dark(#1f7a45,#74d69b))",
      },
      {
        d: "M7.7 12.3h8.4M14.2 10.3l2 2-2 2M16.3 16h-8.4M9.8 14l-2 2 2 2",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-settings-filled": {
    name: "file-type-settings-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
        stroke: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
      },
      {
        d: "M12 9.91C12.61 9.91 12.71 10.78 13.26 11.02 13.81 11.25 14.48 10.69 14.89 11.11 15.33 11.53 14.78 12.22 15.01 12.79 15.23 13.33 16.09 13.41 16.09 14 16.09 14.61 15.22 14.71 14.98 15.26 14.75 15.81 15.31 16.48 14.89 16.89 14.47 17.33 13.78 16.78 13.21 17.01 12.67 17.23 12.59 18.09 12 18.09 11.39 18.09 11.29 17.22 10.74 16.98 10.19 16.75 9.52 17.31 9.11 16.89 8.67 16.47 9.22 15.78 8.99 15.21 8.77 14.67 7.91 14.59 7.91 14 7.91 13.39 8.78 13.29 9.02 12.74 9.25 12.19 8.69 11.52 9.11 11.11 9.53 10.67 10.22 11.22 10.79 10.99 11.33 10.77 11.41 9.91 12 9.91z",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
      {
        d: "M10.75 14a1.25 1.25 0 1 0 2.5 0 1.25 1.25 0 1 0 -2.5 0z",
        fill: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        stroke: "none",
      },
    ],
  },
  "file-type-config-filled": {
    name: "file-type-config-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
        stroke: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
      },
      {
        d: "M7.6 12.1h1.2M12.4 12.1h4M7.6 16h4M15.2 16h1.2",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
      {
        d: "M9.1 12.1a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0 -3 0zM11.9 16a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0 -3 0z",
        fill: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        stroke: "none",
      },
    ],
  },
  "file-type-lock-filled": {
    name: "file-type-lock-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
        stroke: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
      },
      {
        d: "M10 13v-1a2 2 0 0 1 4 0v1",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
      {
        d: "M9.9 13h4.199999999999999a1.3 1.3 0 0 1 1.3 1.3v2.1a1.3 1.3 0 0 1 -1.3 1.3h-4.199999999999999a1.3 1.3 0 0 1 -1.3 -1.3v-2.1a1.3 1.3 0 0 1 1.3 -1.3z",
        fill: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        stroke: "none",
      },
    ],
  },
  "file-type-key-filled": {
    name: "file-type-key-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#8a5a00,#f0b75a))",
        stroke: "var(--culmen-icon-file,light-dark(#8a5a00,#f0b75a))",
      },
      {
        d: "M7.6 15.8a2 2 0 1 0 4 0 2 2 0 1 0 -4 0zM11.05 14.35l4.35-4.15M13.6 11.9l1.7 1.7",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-certificate-filled": {
    name: "file-type-certificate-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#1f7a45,#74d69b))",
        stroke: "var(--culmen-icon-file,light-dark(#1f7a45,#74d69b))",
      },
      {
        d: "M9.4 12.6a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0zM10.5 15.1l-0.7 3.1 2.2-1.1 2.2 1.1-0.7-3.1",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-log-filled": {
    name: "file-type-log-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
        stroke: "var(--culmen-icon-file,light-dark(#4a5a78,#a9b8d4))",
      },
      {
        d: "M10.8 11.2h5.6M10.8 14h5.6M10.8 16.8h5.6",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
      {
        d: "M7.05 11.2a0.95 0.95 0 1 0 1.9 0 0.95 0.95 0 1 0 -1.9 0zM7.05 14a0.95 0.95 0 1 0 1.9 0 0.95 0.95 0 1 0 -1.9 0zM7.05 16.8a0.95 0.95 0 1 0 1.9 0 0.95 0.95 0 1 0 -1.9 0z",
        fill: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        stroke: "none",
      },
    ],
  },
  "file-type-diff-filled": {
    name: "file-type-diff-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#0f7a68,#62d6c1))",
        stroke: "var(--culmen-icon-file,light-dark(#0f7a68,#62d6c1))",
      },
      {
        d: "M12 10.2v4.4M9.8 12.4h4.4M9.8 17.4h4.4",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-git-filled": {
    name: "file-type-git-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
        stroke: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
      },
      {
        d: "M9.2 12.6v3M14.8 12.6c0 1.6-1.2 2.1-2.8 2.1h-1.2",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
      {
        d: "M7.85 11.4a1.35 1.35 0 1 0 2.7 0 1.35 1.35 0 1 0 -2.7 0zM7.85 16.9a1.35 1.35 0 1 0 2.7 0 1.35 1.35 0 1 0 -2.7 0zM13.450000000000001 11.4a1.35 1.35 0 1 0 2.7 0 1.35 1.35 0 1 0 -2.7 0z",
        fill: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        stroke: "none",
      },
    ],
  },
  "file-type-container-filled": {
    name: "file-type-container-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#0c6bb8,#6fc0ff))",
        stroke: "var(--culmen-icon-file,light-dark(#0c6bb8,#6fc0ff))",
      },
      {
        d: "M8 14.3h1.4000000000000001a0.6 0.6 0 0 1 0.6 0.6v1.4000000000000001a0.6 0.6 0 0 1 -0.6 0.6h-1.4000000000000001a0.6 0.6 0 0 1 -0.6 -0.6v-1.4000000000000001a0.6 0.6 0 0 1 0.6 -0.6zM11.299999999999999 14.3h1.4000000000000001a0.6 0.6 0 0 1 0.6 0.6v1.4000000000000001a0.6 0.6 0 0 1 -0.6 0.6h-1.4000000000000001a0.6 0.6 0 0 1 -0.6 -0.6v-1.4000000000000001a0.6 0.6 0 0 1 0.6 -0.6zM14.6 14.3h1.4000000000000001a0.6 0.6 0 0 1 0.6 0.6v1.4000000000000001a0.6 0.6 0 0 1 -0.6 0.6h-1.4000000000000001a0.6 0.6 0 0 1 -0.6 -0.6v-1.4000000000000001a0.6 0.6 0 0 1 0.6 -0.6zM11.299999999999999 11h1.4000000000000001a0.6 0.6 0 0 1 0.6 0.6v1.4000000000000001a0.6 0.6 0 0 1 -0.6 0.6h-1.4000000000000001a0.6 0.6 0 0 1 -0.6 -0.6v-1.4000000000000001a0.6 0.6 0 0 1 0.6 -0.6z",
        fill: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        stroke: "none",
      },
    ],
  },
  "file-type-kubernetes-filled": {
    name: "file-type-kubernetes-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
      },
      {
        d: "M7.78 11.15v5.7M11.18 11.15l-3.4 3.5M9.08 13.45l2.2 3.4M13.28 12.5a1.35 1.35 0 1 0 2.7 0 1.35 1.35 0 1 0-2.7 0zM13.03 15.35a1.6 1.5 0 1 0 3.2 0 1.6 1.5 0 1 0-3.2 0z",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-terraform-filled": {
    name: "file-type-terraform-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#6d3fc9,#b99cff))",
        stroke: "var(--culmen-icon-file,light-dark(#6d3fc9,#b99cff))",
      },
      {
        d: "M7.98 11.15h3.9M9.92 11.15v5.7M16.02 11.2c-1-0.2-1.7 0.3-1.7 1.5v4.15M13.63 13.45h2.2",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-node-filled": {
    name: "file-type-node-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#4a7a12,#a9d65c))",
        stroke: "var(--culmen-icon-file,light-dark(#4a7a12,#a9d65c))",
      },
      {
        d: "M12 10.2l3.4 1.95v3.7l-3.4 1.95-3.4-1.95v-3.7z",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-package-filled": {
    name: "file-type-package-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
        stroke: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
      },
      {
        d: "M12 10.2l3.4 1.95v3.7l-3.4 1.95-3.4-1.95v-3.7zM8.6 12.15l3.4 1.95 3.4-1.95M12 14.1v3.7",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-vite-filled": {
    name: "file-type-vite-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff))",
        stroke: "var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff))",
      },
      {
        d: "M13 10.2l-4.1 4.5h3l-0.9 3.3 4.1-4.5h-3z",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-vitest-filled": {
    name: "file-type-vitest-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#4a7a12,#a9d65c))",
        stroke: "var(--culmen-icon-file,light-dark(#4a7a12,#a9d65c))",
      },
      {
        d: "M8.2 14.3l2.5 2.5 5.1-5.4",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-lint-filled": {
    name: "file-type-lint-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff))",
        stroke: "var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff))",
      },
      {
        d: "M7.2 11.4h9.6M7.2 16.5l1.6-1.5 1.6 1.5 1.6-1.5 1.6 1.5 1.6-1.5 1.6 1.5",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-format-filled": {
    name: "file-type-format-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
        stroke: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
      },
      {
        d: "M7.6 11.2h4.6M15.4 11.2h1M7.6 14h1.6M12.4 14h4M7.6 16.8h5.8",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-storybook-filled": {
    name: "file-type-storybook-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
        stroke: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
      },
      {
        d: "M12 8.9l1.9 1.9-1.9 1.9-1.9-1.9zM12 15.3l1.9 1.9-1.9 1.9-1.9-1.9zM8.8 12.1l1.9 1.9-1.9 1.9-1.9-1.9zM15.2 12.1l1.9 1.9-1.9 1.9-1.9-1.9z",
        fill: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        stroke: "none",
      },
    ],
  },
  "file-type-design-filled": {
    name: "file-type-design-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff))",
        stroke: "var(--culmen-icon-file,light-dark(#7a3fb5,#cfa0ff))",
      },
      {
        d: "M7.800000000000001 12.7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0 -5 0zM14.2 12.7h0.9a0.9 0.9 0 0 1 0.9 0.9v3.3a0.9 0.9 0 0 1-0.9 0.9h-3.3a0.9 0.9 0 0 1-0.9-0.9v-0.3",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-image-filled": {
    name: "file-type-image-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#0f7a68,#62d6c1))",
        stroke: "var(--culmen-icon-file,light-dark(#0f7a68,#62d6c1))",
      },
      {
        d: "M7.5 17.1l2.7-3.5 2.1 2.4 1.2-1.3 3 2.4",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
      {
        d: "M13.45 11.4a1.15 1.15 0 1 0 2.3 0 1.15 1.15 0 1 0 -2.3 0z",
        fill: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        stroke: "none",
      },
    ],
  },
  "file-type-vector-filled": {
    name: "file-type-vector-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#8a5a00,#f0b75a))",
        stroke: "var(--culmen-icon-file,light-dark(#8a5a00,#f0b75a))",
      },
      {
        d: "M8.4 16c0-2.8 1.6-4.6 3.6-4.6s3.6 1.8 3.6 4.6",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
      {
        d: "M7.7 15.4h1.4000000000000001a0.4 0.4 0 0 1 0.4 0.4v1.4000000000000001a0.4 0.4 0 0 1 -0.4 0.4h-1.4000000000000001a0.4 0.4 0 0 1 -0.4 -0.4v-1.4000000000000001a0.4 0.4 0 0 1 0.4 -0.4zM14.9 15.4h1.4000000000000001a0.4 0.4 0 0 1 0.4 0.4v1.4000000000000001a0.4 0.4 0 0 1 -0.4 0.4h-1.4000000000000001a0.4 0.4 0 0 1 -0.4 -0.4v-1.4000000000000001a0.4 0.4 0 0 1 0.4 -0.4zM11.3 10.3h1.4000000000000001a0.4 0.4 0 0 1 0.4 0.4v1.4000000000000001a0.4 0.4 0 0 1 -0.4 0.4h-1.4000000000000001a0.4 0.4 0 0 1 -0.4 -0.4v-1.4000000000000001a0.4 0.4 0 0 1 0.4 -0.4z",
        fill: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        stroke: "none",
      },
    ],
  },
  "file-type-font-filled": {
    name: "file-type-font-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
        stroke: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
      },
      {
        d: "M7.33 16.85l2.1-5.7 2.1 5.7M8.07 15.05h2.7M13.28 15a1.7 1.85 0 1 0 3.4 0 1.7 1.85 0 1 0-3.4 0zM16.68 13.15v3.7",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-audio-filled": {
    name: "file-type-audio-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
        stroke: "var(--culmen-icon-file,light-dark(#b0316a,#ff94c0))",
      },
      {
        d: "M10.6 16.3v-5l4.5-0.9v4.9",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
      {
        d: "M8 16.4a1.4 1.4 0 1 0 2.8 0 1.4 1.4 0 1 0 -2.8 0zM12.5 15.5a1.4 1.4 0 1 0 2.8 0 1.4 1.4 0 1 0 -2.8 0z",
        fill: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        stroke: "none",
      },
    ],
  },
  "file-type-video-filled": {
    name: "file-type-video-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff))",
        stroke: "var(--culmen-icon-file,light-dark(#4338ca,#a5a0ff))",
      },
      {
        d: "M9.9 11.3a0.8 0.8 0 0 1 1.2-0.7l4.3 2.7a0.8 0.8 0 0 1 0 1.4l-4.3 2.7a0.8 0.8 0 0 1-1.2-0.7z",
        fill: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        stroke: "none",
      },
    ],
  },
  "file-type-pdf-filled": {
    name: "file-type-pdf-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
        stroke: "var(--culmen-icon-file,light-dark(#c5221f,#ff8f87))",
      },
      {
        d: "M6.9 16.85v-5.7h0.9a1.6 1.6 0 0 1 0 3.2h-0.9M10.85 11.15h0.8a1.8 2.2 0 0 1 1.8 2.2v1.3a1.8 2.2 0 0 1-1.8 2.2h-0.8zM17.1 11.15h-2.2v5.7M14.9 14h1.8",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.15",
      },
    ],
  },
  "file-type-word-filled": {
    name: "file-type-word-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
        stroke: "var(--culmen-icon-file,light-dark(#2563c9,#7fb0ff))",
      },
      {
        d: "M8.7 11.15l1.55 5.7 1.75-4.6 1.75 4.6 1.55-5.7",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-presentation-filled": {
    name: "file-type-presentation-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
        stroke: "var(--culmen-icon-file,light-dark(#c2410c,#ff9a66))",
      },
      {
        d: "M11.2 11.1a3.5 3.5 0 1 0 3.5 3.5h-3.5zM13.7 10.1a3 3 0 0 1 2.4 2.4h-2.4z",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-spreadsheet-filled": {
    name: "file-type-spreadsheet-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#1f7a45,#74d69b))",
        stroke: "var(--culmen-icon-file,light-dark(#1f7a45,#74d69b))",
      },
      {
        d: "M8.799999999999999 10.9h6.4a1.2 1.2 0 0 1 1.2 1.2v4.199999999999999a1.2 1.2 0 0 1 -1.2 1.2h-6.4a1.2 1.2 0 0 1 -1.2 -1.2v-4.199999999999999a1.2 1.2 0 0 1 1.2 -1.2zM7.6 14.2h8.8M12 10.9v6.6",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
  "file-type-archive-filled": {
    name: "file-type-archive-filled",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-file,light-dark(#7a5b2e,#dcb87c))",
        stroke: "var(--culmen-icon-file,light-dark(#7a5b2e,#dcb87c))",
      },
      {
        d: "M8.3 10.6h7.3999999999999995a0.6 0.6 0 0 1 0.6 0.6v1.2a0.6 0.6 0 0 1 -0.6 0.6h-7.3999999999999995a0.6 0.6 0 0 1 -0.6 -0.6v-1.2a0.6 0.6 0 0 1 0.6 -0.6zM8.6 13v3.4a1.2 1.2 0 0 0 1.2 1.2h4.4a1.2 1.2 0 0 0 1.2-1.2v-3.4M11 15.2h2",
        stroke: "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))",
        "stroke-width": "1.6",
      },
    ],
  },
};
