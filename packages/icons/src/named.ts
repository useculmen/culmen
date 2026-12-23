import type { IconDrawing } from "./drawing.ts";
import type { IconName } from "./names.ts";

export const namedIcons: Record<IconName, IconDrawing> = {
  add: {
    name: "add",
    style: "transform-origin:12px 12px;transform:rotate(calc(var(--culmen-icon-play,0)*45deg))",
    paths: [{ d: "M12 4L12 20M4 12L20 12" }],
  },
  "add-circle": {
    name: "add-circle",
    paths: [
      {
        d: "M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M12 7.9v8.2M7.9 12h8.2",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  remove: {
    name: "remove",
    style:
      "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    paths: [{ d: "M4 12L20 12" }],
  },
  close: {
    name: "close",
    style: "transform-origin:12px 12px;transform:rotate(calc(var(--culmen-icon-play,0)*45deg))",
    paths: [{ d: "M5.5 5.5L18.5 18.5M18.5 5.5L5.5 18.5" }],
  },
  "close-circle": {
    name: "close-circle",
    paths: [
      {
        d: "M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M9.1 9.1l5.8 5.8M14.9 9.1l-5.8 5.8",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  check: {
    name: "check",
    paths: [
      {
        d: "M4.25 12.9l5.1 5.1L19.75 6.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  "check-all": {
    name: "check-all",
    paths: [
      { d: "M2.75 12.75L7.15 17.15L7.87 16.35M11.99 11.75L15.75 7.55" },
      {
        d: "M8.6 12.75l4.4 4.4 8.6-9.6",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  search: {
    name: "search",
    style:
      "transform-origin:10.25px 10.25px;transform:rotate(calc(var(--culmen-icon-play,0)*-14deg))",
    paths: [
      {
        d: "M3.25 10.25C3.25 14.12 6.38 17.25 10.25 17.25C14.12 17.25 17.25 14.12 17.25 10.25C17.25 6.38 14.12 3.25 10.25 3.25C6.38 3.25 3.25 6.38 3.25 10.25z",
      },
      { d: "M17.75 17.75L20.9 20.9", stroke: "var(--culmen-icon-peak,currentColor)" },
    ],
  },
  filter: {
    name: "filter",
    paths: [
      { d: "M2.75 6L21.25 6" },
      {
        d: "M6.25 12.25h11.5M10 18.5h4",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
      },
    ],
  },
  "filter-off": {
    name: "filter-off",
    paths: [
      { d: "M10.46 6L21.25 6M6.25 12.25L7.93 12.25M16.55 12.25L17.75 12.25M10 18.5L14 18.5" },
      {
        d: "M3.5 3.5l17 17",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  sort: {
    name: "sort",
    paths: [
      { d: "M7 19.5L7 4.5M3.75 7.75L7 4.5L10.25 7.75" },
      {
        d: "M17 4.5v15M13.75 16.25L17 19.5l3.25-3.25",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
      },
    ],
  },
  "sort-ascending": {
    name: "sort-ascending",
    paths: [
      { d: "M3.25 6L8.25 6M3.25 12L10.25 12M3.25 18L12.25 18" },
      {
        d: "M17.5 19V5M14.25 8.25L17.5 5l3.25 3.25",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  "sort-descending": {
    name: "sort-descending",
    paths: [
      { d: "M3.25 6L12.25 6M3.25 12L10.25 12M3.25 18L8.25 18" },
      {
        d: "M17.5 5v14M14.25 15.75L17.5 19l3.25-3.25",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
      },
    ],
  },
  refresh: {
    name: "refresh",
    style: "transform-origin:12px 12px;transform:rotate(calc(var(--culmen-icon-play,0)*45deg))",
    paths: [
      {
        d: "M20.25 12C20.25 15.42 18.14 18.49 14.94 19.71C11.75 20.93 8.13 20.05 5.85 17.5M5.6 21.4L5.6 17.3L9.7 17.3",
      },
      {
        d: "M3.75 12a8.25 8.25 0 0 1 14.4-5.5M18.4 2.6v4.1h-4.1",
        stroke: "var(--culmen-icon-peak,currentColor)",
      },
    ],
  },
  undo: {
    name: "undo",
    style:
      "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    paths: [
      {
        d: "M8.75 4.5L3.75 9.5L8.75 14.5M3.75 9.5L15 9.5C17.83 9.5 20.13 11.79 20.13 14.63C20.13 17.46 17.83 19.75 15 19.75L9 19.75",
      },
    ],
  },
  redo: {
    name: "redo",
    style:
      "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    paths: [
      {
        d: "M15.25 4.5L20.25 9.5L15.25 14.5M20.25 9.5L9 9.5C6.17 9.5 3.88 11.79 3.88 14.63C3.88 17.46 6.17 19.75 9 19.75L15 19.75",
      },
    ],
  },
  share: {
    name: "share",
    paths: [
      {
        d: "M7.6 9.5H7A3.25 3.25 0 0 0 3.75 12.75v4.75A3.25 3.25 0 0 0 7 20.75h10a3.25 3.25 0 0 0 3.25-3.25v-4.75A3.25 3.25 0 0 0 17 9.5z",
        fill: "var(--culmen-icon-body,none)",
        stroke: "none",
      },
      {
        d: "M6.35 9.57C4.86 9.87 3.75 11.18 3.75 12.75L3.75 17.5C3.75 19.29 5.21 20.75 7 20.75L17 20.75C18.79 20.75 20.25 19.29 20.25 17.5L20.25 12.75C20.25 11.18 19.14 9.87 17.65 9.57",
      },
      {
        d: "M12 14.75V3.5M8.1 7.1L12 3.25l3.9 3.85",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  "external-link": {
    name: "external-link",
    paths: [
      {
        d: "M10.25 4.5L7.25 4.5C5.18 4.5 3.5 6.18 3.5 8.25L3.5 16.75C3.5 18.82 5.18 20.5 7.25 20.5L15.75 20.5C17.82 20.5 19.5 18.82 19.5 16.75L19.5 13.75",
      },
      {
        d: "M14.25 3.5h6.25v6.25M20 4l-8 8",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*1.5px),calc(var(--culmen-icon-play,0)*-1.5px))",
      },
    ],
  },
  link: {
    name: "link",
    paths: [
      {
        d: "M9.25 7.25L7.5 7.25C4.88 7.25 2.75 9.38 2.75 12C2.75 14.62 4.88 16.75 7.5 16.75L9.25 16.75M14.75 7.25L16.5 7.25C19.12 7.25 21.25 9.38 21.25 12C21.25 14.62 19.12 16.75 16.5 16.75L14.75 16.75",
      },
      {
        d: "M8.75 12h6.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  unlink: {
    name: "unlink",
    paths: [
      {
        d: "M8.75 7.25L7.5 7.25C4.88 7.25 2.75 9.38 2.75 12C2.75 14.62 4.88 16.75 7.5 16.75L8.75 16.75M15.25 7.25L16.5 7.25C19.12 7.25 21.25 9.38 21.25 12C21.25 14.62 19.12 16.75 16.5 16.75L15.25 16.75",
      },
      {
        d: "M12 3.25v3.25M12 17.5v3.25",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  maximize: {
    name: "maximize",
    paths: [
      { d: "M10 20.25L3.75 20.25L3.75 14M4.25 19.75L9.75 14.25" },
      {
        d: "M14 3.75h6.25V10M19.75 4.25l-5.5 5.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*1.5px),calc(var(--culmen-icon-play,0)*-1.5px))",
      },
    ],
  },
  minimize: {
    name: "minimize",
    paths: [
      { d: "M3.75 14L10 14L10 20.25M9.5 14.5L3.75 20.25" },
      {
        d: "M20.25 10H14V3.75M14.5 9.5l5.75-5.75",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:20px 4px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  fullscreen: {
    name: "fullscreen",
    paths: [
      {
        d: "M3.5 9L3.5 7.25C3.5 5.18 5.18 3.5 7.25 3.5L9 3.5M9 20.5L7.25 20.5C5.18 20.5 3.5 18.82 3.5 16.75L3.5 15M20.5 15L20.5 16.75C20.5 18.82 18.82 20.5 16.75 20.5L15 20.5",
      },
      {
        d: "M15 3.5h1.75a3.75 3.75 0 0 1 3.75 3.75V9",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  "exit-fullscreen": {
    name: "exit-fullscreen",
    paths: [
      {
        d: "M9 3.5L9 5.25C9 7.32 7.32 9 5.25 9L3.5 9M9 20.5L9 18.75C9 16.68 7.32 15 5.25 15L3.5 15M15 20.5L15 18.75C15 16.68 16.68 15 18.75 15L20.5 15",
      },
      {
        d: "M15 3.5v1.75A3.75 3.75 0 0 0 18.75 9h1.75",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:21px 3px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  "zoom-in": {
    name: "zoom-in",
    paths: [
      {
        d: "M3 10.25C3 14.25 6.25 17.5 10.25 17.5C14.25 17.5 17.5 14.25 17.5 10.25C17.5 6.25 14.25 3 10.25 3C6.25 3 3 6.25 3 10.25z",
      },
      { d: "M15.5 15.5L20.9 20.9" },
      {
        d: "M10.25 7.4v5.7M7.4 10.25h5.7",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:10.25px 10.25px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  "zoom-out": {
    name: "zoom-out",
    paths: [
      {
        d: "M3 10.25C3 14.25 6.25 17.5 10.25 17.5C14.25 17.5 17.5 14.25 17.5 10.25C17.5 6.25 14.25 3 10.25 3C6.25 3 3 6.25 3 10.25z",
      },
      { d: "M15.5 15.5L20.9 20.9" },
      {
        d: "M7.4 10.25h5.7",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  "more-horizontal": {
    name: "more-horizontal",
    paths: [
      {
        d: "M3.25 12a1.75 1.75 0 1 0 3.5 0 1.75 1.75 0 1 0-3.5 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
      {
        d: "M10.25 12a1.75 1.75 0 1 0 3.5 0 1.75 1.75 0 1 0-3.5 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
      {
        d: "M17.25 12a1.75 1.75 0 1 0 3.5 0 1.75 1.75 0 1 0-3.5 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  "more-vertical": {
    name: "more-vertical",
    paths: [
      {
        d: "M10.25 5a1.75 1.75 0 1 0 3.5 0 1.75 1.75 0 1 0-3.5 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
      {
        d: "M10.25 12a1.75 1.75 0 1 0 3.5 0 1.75 1.75 0 1 0-3.5 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
      {
        d: "M10.25 19a1.75 1.75 0 1 0 3.5 0 1.75 1.75 0 1 0-3.5 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  menu: {
    name: "menu",
    paths: [
      { d: "M3.5 6L20.5 6M3.5 18L20.5 18" },
      {
        d: "M3.5 12h11",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  "drag-handle": {
    name: "drag-handle",
    paths: [
      {
        d: "M7.15 5.5a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
      {
        d: "M7.15 12a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
      {
        d: "M7.15 18.5a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
      {
        d: "M13.65 5.5a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
      {
        d: "M13.65 12a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
      {
        d: "M13.65 18.5a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  settings: {
    name: "settings",
    style: "transform-origin:12px 12px;transform:rotate(calc(var(--culmen-icon-play,0)*45deg))",
    paths: [
      {
        d: "M12 2.9C13.35 2.9 13.57 4.85 14.81 5.37 16.02 5.88 17.51 4.64 18.43 5.57 19.39 6.52 18.17 8.05 18.68 9.3 19.17 10.51 21.1 10.69 21.1 12 21.1 13.35 19.15 13.57 18.63 14.81 18.12 16.02 19.36 17.51 18.43 18.43 17.48 19.39 15.95 18.17 14.7 18.68 13.49 19.17 13.31 21.1 12 21.1 10.65 21.1 10.43 19.15 9.19 18.63 7.98 18.12 6.49 19.36 5.57 18.43 4.61 17.48 5.83 15.95 5.32 14.7 4.83 13.49 2.9 13.31 2.9 12 2.9 10.65 4.85 10.43 5.37 9.19 5.88 7.98 4.64 6.49 5.57 5.57 6.52 4.61 8.05 5.83 9.3 5.32 10.51 4.83 10.69 2.9 12 2.9z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M9.4 12a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0z",
        stroke: "var(--culmen-icon-peak,currentColor)",
      },
    ],
  },
  adjust: {
    name: "adjust",
    paths: [
      { d: "M2.75 7.5L8.53 7.5M20.48 7.5L21.25 7.5M2.75 16.5L3.52 16.5M15.47 16.5L21.25 16.5" },
      {
        d: "M11.8 7.5a2.7 2.7 0 1 0 5.4 0 2.7 2.7 0 1 0-5.4 0z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*-1.1px),calc(var(--culmen-icon-play,0)*0px))",
      },
      {
        d: "M6.8 16.5a2.7 2.7 0 1 0 5.4 0 2.7 2.7 0 1 0-5.4 0z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*1.1px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  login: {
    name: "login",
    paths: [
      {
        d: "M13 3.5L16.75 3.5C18.82 3.5 20.5 5.18 20.5 7.25L20.5 16.75C20.5 18.82 18.82 20.5 16.75 20.5L13 20.5",
      },
      {
        d: "M3.5 12h11M10.5 8l4 4-4 4",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  logout: {
    name: "logout",
    paths: [
      {
        d: "M11 3.5L7.25 3.5C5.18 3.5 3.5 5.18 3.5 7.25L3.5 16.75C3.5 18.82 5.18 20.5 7.25 20.5L11 20.5",
      },
      {
        d: "M9.5 12h11M16.5 8l4 4-4 4",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  pin: {
    name: "pin",
    paths: [
      {
        d: "M8.3 2.9h7.4a0.8 0.8 0 0 1 0.8 0.95l-0.95 5.3 2.7 3.2a1.2 1.2 0 0 1-0.9 2H6.65a1.2 1.2 0 0 1-0.9-2l2.7-3.2-0.95-5.3a0.8 0.8 0 0 1 0.8-0.95z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M12 17.75v3.4",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
      },
    ],
  },
  unpin: {
    name: "unpin",
    paths: [
      {
        d: "M8.3 2.9h7.4a0.8 0.8 0 0 1 0.8 0.95l-0.95 5.3 2.7 3.2a1.2 1.2 0 0 1-0.9 2H6.65a1.2 1.2 0 0 1-0.9-2l2.7-3.2-0.95-5.3a0.8 0.8 0 0 1 0.8-0.95z",
        fill: "var(--culmen-icon-body,none)",
        stroke: "none",
      },
      {
        d: "M7.56 3.37C7.59 3.31 7.63 3.24 7.67 3.18C7.83 3 8.06 2.9 8.3 2.9L15.7 2.9C15.94 2.9 16.17 3 16.33 3.18C16.48 3.37 16.55 3.61 16.5 3.85L15.55 9.15L18.25 12.35C18.57 12.7 18.64 13.21 18.45 13.64C18.39 13.78 18.31 13.9 18.2 14M9.99 14.35L6.65 14.35C6.18 14.35 5.74 14.07 5.55 13.64C5.36 13.21 5.43 12.7 5.75 12.35L6.82 11.08",
      },
      { d: "M12 16.19L12 21.15" },
      {
        d: "M3.5 3.5l17 17",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  bookmark: {
    name: "bookmark",
    paths: [
      {
        d: "M7 2.9h10a2 2 0 0 1 2 2v14.5a1.2 1.2 0 0 1-1.9 1L12 16.9l-5.1 3.5a1.2 1.2 0 0 1-1.9-1V4.9a2 2 0 0 1 2-2z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M9 8h6",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  "bookmark-off": {
    name: "bookmark-off",
    paths: [
      {
        d: "M7 2.9h10a2 2 0 0 1 2 2v14.5a1.2 1.2 0 0 1-1.9 1L12 16.9l-5.1 3.5a1.2 1.2 0 0 1-1.9-1V4.9a2 2 0 0 1 2-2z",
        fill: "var(--culmen-icon-body,none)",
        stroke: "none",
      },
      {
        d: "M7.21 2.9L17 2.9C17.53 2.9 18.04 3.11 18.41 3.49C18.79 3.86 19 4.37 19 4.9L19 14.57M14.23 18.43L12 16.9L6.9 20.4C6.53 20.67 6.04 20.7 5.64 20.49C5.24 20.28 4.99 19.85 5 19.4L5 9.43",
      },
      {
        d: "M3.5 3.5l17 17",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  favorite: {
    name: "favorite",
    paths: [
      {
        d: "M12 20.4c-0.75 0-1.4-0.35-2-0.85C5.6 16 2.75 13 2.75 9.1a5.1 5.1 0 0 1 9.25-2.9 5.1 5.1 0 0 1 9.25 2.9c0 3.9-2.85 6.9-7.25 10.45-0.6 0.5-1.25 0.85-2 0.85z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  "favorite-off": {
    name: "favorite-off",
    paths: [
      {
        d: "M12 20.4c-0.75 0-1.4-0.35-2-0.85C5.6 16 2.75 13 2.75 9.1a5.1 5.1 0 0 1 9.25-2.9 5.1 5.1 0 0 1 9.25 2.9c0 3.9-2.85 6.9-7.25 10.45-0.6 0.5-1.25 0.85-2 0.85z",
        fill: "var(--culmen-icon-body,none)",
        stroke: "none",
      },
      {
        d: "M14.54 19.11C14.36 19.26 14.18 19.4 14 19.55C13.4 20.05 12.75 20.4 12 20.4C11.25 20.4 10.6 20.05 10 19.55C5.6 16 2.75 13 2.75 9.1C2.76 8.5 2.87 7.93 3.07 7.39M8.31 4.08C9.76 4.22 11.12 4.97 12 6.2C13.28 4.41 15.57 3.64 17.68 4.3C19.78 4.96 21.22 6.89 21.25 9.1C21.25 11.13 20.48 12.92 19.11 14.67",
      },
      {
        d: "M3.5 3.5l17 17",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  star: {
    name: "star",
    paths: [
      {
        d: "M10.47 4.9A1.7 1.7 0 0 1 13.53 4.9L14.94 7.83A1.02 1.02 0 0 0 15.72 8.4L18.94 8.83A1.7 1.7 0 0 1 19.89 11.75L17.54 13.99A1.02 1.02 0 0 0 17.24 14.91L17.82 18.11A1.7 1.7 0 0 1 15.34 19.91L12.49 18.36A1.02 1.02 0 0 0 11.51 18.36L8.66 19.91A1.7 1.7 0 0 1 6.18 18.11L6.76 14.91A1.02 1.02 0 0 0 6.46 13.99L4.11 11.75A1.7 1.7 0 0 1 5.06 8.83L8.28 8.4A1.02 1.02 0 0 0 9.06 7.83z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  "star-half": {
    name: "star-half",
    paths: [
      {
        d: "M10.47 4.9A1.7 1.7 0 0 1 13.53 4.9L14.94 7.83A1.02 1.02 0 0 0 15.72 8.4L18.94 8.83A1.7 1.7 0 0 1 19.89 11.75L17.54 13.99A1.02 1.02 0 0 0 17.24 14.91L17.82 18.11A1.7 1.7 0 0 1 15.34 19.91L12.49 18.36A1.02 1.02 0 0 0 11.51 18.36L8.66 19.91A1.7 1.7 0 0 1 6.18 18.11L6.76 14.91A1.02 1.02 0 0 0 6.46 13.99L4.11 11.75A1.7 1.7 0 0 1 5.06 8.83L8.28 8.4A1.02 1.02 0 0 0 9.06 7.83z",
        fill: "var(--culmen-icon-body,none)",
        stroke: "none",
      },
      {
        d: "M14.09 6.06L14.94 7.83C15.09 8.14 15.38 8.35 15.72 8.4L18.94 8.83C19.59 8.91 20.13 9.37 20.34 9.99C20.54 10.61 20.37 11.3 19.89 11.75L17.54 13.99C17.29 14.23 17.18 14.57 17.24 14.91L17.82 18.11C17.94 18.75 17.67 19.41 17.15 19.79C16.62 20.17 15.92 20.22 15.34 19.91L14.09 19.23",
      },
      {
        d: "M12 3.09A1.87 1.87 0 0 0 10.32 4.15L8.77 7.37A1.12 1.12 0 0 1 7.91 8L4.37 8.47A1.87 1.87 0 0 0 3.32 11.68L5.91 14.14A1.12 1.12 0 0 1 6.24 15.16L5.6 18.68A1.87 1.87 0 0 0 8.33 20.66L11.46 18.95A1.12 1.12 0 0 1 12 18.82z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  "star-off": {
    name: "star-off",
    paths: [
      {
        d: "M10.47 4.9A1.7 1.7 0 0 1 13.53 4.9L14.94 7.83A1.02 1.02 0 0 0 15.72 8.4L18.94 8.83A1.7 1.7 0 0 1 19.89 11.75L17.54 13.99A1.02 1.02 0 0 0 17.24 14.91L17.82 18.11A1.7 1.7 0 0 1 15.34 19.91L12.49 18.36A1.02 1.02 0 0 0 11.51 18.36L8.66 19.91A1.7 1.7 0 0 1 6.18 18.11L6.76 14.91A1.02 1.02 0 0 0 6.46 13.99L4.11 11.75A1.7 1.7 0 0 1 5.06 8.83L8.28 8.4A1.02 1.02 0 0 0 9.06 7.83z",
        fill: "var(--culmen-icon-body,none)",
        stroke: "none",
      },
      {
        d: "M10.03 5.82L10.47 4.9C10.75 4.31 11.35 3.94 12 3.94C12.65 3.94 13.25 4.31 13.53 4.9L14.94 7.83C15.09 8.14 15.38 8.35 15.72 8.4L18.94 8.83C19.59 8.91 20.13 9.37 20.34 9.99C20.54 10.61 20.37 11.3 19.89 11.75L17.88 13.66M15.91 20.1C15.71 20.07 15.52 20.01 15.34 19.91L12.49 18.36C12.18 18.19 11.82 18.19 11.51 18.36L8.66 19.91C8.08 20.22 7.38 20.17 6.85 19.79C6.33 19.41 6.06 18.75 6.18 18.11L6.76 14.91C6.82 14.57 6.71 14.23 6.46 13.99L4.11 11.75C3.63 11.3 3.46 10.61 3.66 9.99C3.83 9.48 4.22 9.09 4.71 8.91",
      },
      {
        d: "M3.5 3.5l17 17",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  flag: {
    name: "flag",
    paths: [
      { d: "M4.5 21.25L4.5 2.75" },
      {
        d: "M8.2 4h10.3a1.25 1.25 0 0 1 1 2L17.6 8.6l1.9 2.6a1.25 1.25 0 0 1-1 2H8.2a0.7 0.7 0 0 1-0.7-0.7V4.7a0.7 0.7 0 0 1 0.7-0.7z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:7.5px 8.6px;transform:scale(calc(1 + var(--culmen-icon-play,0)*-0.22),calc(1 + var(--culmen-icon-play,0)*0))",
      },
    ],
  },
  tag: {
    name: "tag",
    paths: [
      {
        d: "M3 5.85A2.6 2.6 0 0 1 5.6 3.25L11.94 3.25A1.6 1.6 0 0 1 13.07 3.72L20.09 10.7A2.4 2.4 0 0 1 20.1 14.1L14.08 20.12A2.4 2.4 0 0 1 10.7 20.14L3.48 13.07A1.6 1.6 0 0 1 3 11.93z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M6.3 8.2a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:8px 8.2px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  visible: {
    name: "visible",
    paths: [
      {
        d: "M3.1 13.1a2.4 2.4 0 0 1 0-2.2C5 7.2 8.2 4.9 12 4.9s7 2.3 8.9 6a2.4 2.4 0 0 1 0 2.2c-1.9 3.7-5.1 6-8.9 6s-7-2.3-8.9-6z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M9.4 12a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  hidden: {
    name: "hidden",
    paths: [
      {
        d: "M3.1 13.1a2.4 2.4 0 0 1 0-2.2C5 7.2 8.2 4.9 12 4.9s7 2.3 8.9 6a2.4 2.4 0 0 1 0 2.2c-1.9 3.7-5.1 6-8.9 6s-7-2.3-8.9-6z",
        fill: "var(--culmen-icon-body,none)",
        stroke: "none",
      },
      {
        d: "M14.51 18.75C13.71 18.98 12.87 19.1 12 19.1C8.2 19.1 5 16.8 3.1 13.1C2.74 12.41 2.74 11.59 3.1 10.9C3.5 10.13 3.95 9.42 4.45 8.78M9.49 5.25C10.29 5.02 11.13 4.9 12 4.9C15.8 4.9 19 7.2 20.9 10.9C21.26 11.59 21.26 12.41 20.9 13.1C20.5 13.87 20.05 14.58 19.55 15.22",
      },
      {
        d: "M3.5 3.5l17 17",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  "chevron-up": {
    name: "chevron-up",
    style:
      "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
    paths: [{ d: "M5 15.5L12 8.5L19 15.5" }],
  },
  "chevron-down": {
    name: "chevron-down",
    style:
      "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
    paths: [{ d: "M5 8.5L12 15.5L19 8.5" }],
  },
  "chevron-left": {
    name: "chevron-left",
    style:
      "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    paths: [{ d: "M15.5 5L8.5 12L15.5 19" }],
  },
  "chevron-right": {
    name: "chevron-right",
    style:
      "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    paths: [{ d: "M8.5 5L15.5 12L8.5 19" }],
  },
  "chevrons-left": {
    name: "chevrons-left",
    paths: [
      { d: "M19 5.5L12.5 12L19 18.5" },
      {
        d: "M11.5 5.5L5 12l6.5 6.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  "chevrons-right": {
    name: "chevrons-right",
    paths: [
      { d: "M5 5.5L11.5 12L5 18.5" },
      {
        d: "M12.5 5.5L19 12l-6.5 6.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  "chevrons-up-down": {
    name: "chevrons-up-down",
    style:
      "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    paths: [{ d: "M7 9L12 4L17 9M7 15L12 20L17 15" }],
  },
  "arrow-up": {
    name: "arrow-up",
    style:
      "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
    paths: [{ d: "M12 20L12 4M5 11L12 4L19 11" }],
  },
  "arrow-down": {
    name: "arrow-down",
    style:
      "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
    paths: [{ d: "M12 4L12 20M5 13L12 20L19 13" }],
  },
  "arrow-left": {
    name: "arrow-left",
    style:
      "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    paths: [{ d: "M20 12L4 12M11 5L4 12L11 19" }],
  },
  "arrow-right": {
    name: "arrow-right",
    style:
      "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    paths: [{ d: "M4 12L20 12M13 5L20 12L13 19" }],
  },
  "arrow-up-right": {
    name: "arrow-up-right",
    style:
      "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*1.5px),calc(var(--culmen-icon-play,0)*-1.5px))",
    paths: [{ d: "M6 18L18 6M8.5 6L18 6L18 15.5" }],
  },
  "caret-down": {
    name: "caret-down",
    paths: [
      {
        d: "M6.52 10.59A1.6 1.6 0 0 1 7.78 8L16.22 8A1.6 1.6 0 0 1 17.48 10.59L13.26 15.99A1.6 1.6 0 0 1 10.74 15.99z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
      },
    ],
  },
  "caret-right": {
    name: "caret-right",
    paths: [
      {
        d: "M8 7.78A1.6 1.6 0 0 1 10.59 6.52L15.99 10.74A1.6 1.6 0 0 1 15.99 13.26L10.59 17.48A1.6 1.6 0 0 1 8 16.22z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  "corner-down-left": {
    name: "corner-down-left",
    style:
      "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    paths: [
      { d: "M20 4.25L20 10.25C20 12.74 17.99 14.75 15.5 14.75L4 14.75M9 9.75L4 14.75L9 19.75" },
    ],
  },
  home: {
    name: "home",
    paths: [
      {
        d: "M3.25 11.6a3.2 3.2 0 0 1 1.1-2.4L10 4.2a3 3 0 0 1 4 0l5.65 5a3.2 3.2 0 0 1 1.1 2.4V17.5a3.25 3.25 0 0 1-3.25 3.25h-11a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M9.5 16.4h5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  info: {
    name: "info",
    paths: [
      {
        d: "M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M10.7 7.7a1.3 1.3 0 1 0 2.6 0 1.3 1.3 0 1 0-2.6 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
      {
        d: "M12 11.4v5.1",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  success: {
    name: "success",
    paths: [
      {
        d: "M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M7.9 12.4l2.9 2.9 5.4-6.1",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  warning: {
    name: "warning",
    paths: [
      {
        d: "M9.39 5.17A3 3 0 0 1 14.61 5.17L20.84 16.11A3 3 0 0 1 18.24 20.6L5.76 20.6A3 3 0 0 1 3.16 16.11z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M10.75 16.7a1.25 1.25 0 1 0 2.5 0 1.25 1.25 0 1 0-2.5 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
      {
        d: "M12 9.4v3.9",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  error: {
    name: "error",
    paths: [
      {
        d: "M7.37 3.13A1.8 1.8 0 0 1 8.65 2.6L15.35 2.6A1.8 1.8 0 0 1 16.63 3.13L20.87 7.37A1.8 1.8 0 0 1 21.4 8.65L21.4 15.35A1.8 1.8 0 0 1 20.87 16.63L16.63 20.87A1.8 1.8 0 0 1 15.35 21.4L8.65 21.4A1.8 1.8 0 0 1 7.37 20.87L3.13 16.63A1.8 1.8 0 0 1 2.6 15.35L2.6 8.65A1.8 1.8 0 0 1 3.13 7.37z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M10.7 16.4a1.3 1.3 0 1 0 2.6 0 1.3 1.3 0 1 0-2.6 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
      {
        d: "M12 7.5v5.2",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  help: {
    name: "help",
    paths: [
      {
        d: "M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M10.8 16.9a1.2 1.2 0 1 0 2.4 0 1.2 1.2 0 1 0-2.4 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
      {
        d: "M9.3 9.5a2.75 2.75 0 1 1 4.1 2.4c-0.9 0.5-1.4 1-1.4 1.9",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  "help-center": {
    name: "help-center",
    paths: [
      {
        d: "M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M5.46 5.46L7.46 7.46M18.54 5.46L16.54 7.46M5.46 18.54L7.46 16.54M18.54 18.54L16.54 16.54",
      },
      {
        d: "M8.7 12a3.3 3.3 0 1 0 6.6 0 3.3 3.3 0 1 0-6.6 0z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  loading: {
    name: "loading",
    style: "transform-origin:12px 12px;transform:rotate(calc(var(--culmen-icon-play,0)*45deg))",
    paths: [{ d: "M12 3A9 9 0 1 1 3 12", stroke: "var(--culmen-icon-peak,currentColor)" }],
  },
  pending: {
    name: "pending",
    paths: [
      {
        d: "M8.09 20.38C7.41 20.06 6.77 19.66 6.18 19.19M3.99 16.63C3.61 15.98 3.32 15.28 3.11 14.55M2.79 11.19C2.85 10.44 3.01 9.7 3.25 8.99M4.91 6.05C5.4 5.47 5.95 4.96 6.56 4.52",
      },
      {
        d: "M12 2.75A9.25 9.25 0 0 1 12 21.25M12 7.5v4.75l3 1.9",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  blocked: {
    name: "blocked",
    paths: [
      {
        d: "M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M8 8l8 8",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  circle: {
    name: "circle",
    style:
      "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    paths: [
      {
        d: "M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z",
        fill: "var(--culmen-icon-body,none)",
      },
    ],
  },
  "circle-dashed": {
    name: "circle-dashed",
    style: "transform-origin:12px 12px;transform:rotate(calc(var(--culmen-icon-play,0)*45deg))",
    paths: [
      {
        d: "M10.55 2.86C11.51 2.71 12.49 2.71 13.45 2.86M17.44 4.52C18.22 5.09 18.91 5.78 19.48 6.56M21.14 10.55C21.29 11.51 21.29 12.49 21.14 13.45M19.48 17.44C18.91 18.22 18.22 18.91 17.44 19.48M13.45 21.14C12.49 21.29 11.51 21.29 10.55 21.14M6.56 19.48C5.78 18.91 5.09 18.22 4.52 17.44M2.86 13.45C2.71 12.49 2.71 11.51 2.86 10.55M4.52 6.56C5.09 5.78 5.78 5.09 6.56 4.52",
      },
    ],
  },
  "circle-dot": {
    name: "circle-dot",
    paths: [
      {
        d: "M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  square: {
    name: "square",
    style:
      "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    paths: [
      {
        d: "M7.5 3.25h9a4.25 4.25 0 0 1 4.25 4.25v9a4.25 4.25 0 0 1-4.25 4.25h-9a4.25 4.25 0 0 1-4.25-4.25v-9a4.25 4.25 0 0 1 4.25-4.25z",
        fill: "var(--culmen-icon-body,none)",
      },
    ],
  },
  checkbox: {
    name: "checkbox",
    paths: [
      {
        d: "M7.5 3.25h9a4.25 4.25 0 0 1 4.25 4.25v9a4.25 4.25 0 0 1-4.25 4.25h-9a4.25 4.25 0 0 1-4.25-4.25v-9a4.25 4.25 0 0 1 4.25-4.25z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M7.9 12.4l2.9 2.9 5.4-6.1",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  list: {
    name: "list",
    paths: [
      { d: "M9.25 5.5L20.75 5.5M9.25 12L20.75 12M9.25 18.5L20.75 18.5" },
      {
        d: "M3.1 5.5a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
      {
        d: "M3.1 12a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
      {
        d: "M3.1 18.5a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  grid: {
    name: "grid",
    paths: [
      {
        d: "M5.45 3.25h2.6a2.2 2.2 0 0 1 2.2 2.2v2.6a2.2 2.2 0 0 1-2.2 2.2h-2.6a2.2 2.2 0 0 1-2.2-2.2v-2.6a2.2 2.2 0 0 1 2.2-2.2zM5.45 13.75h2.6a2.2 2.2 0 0 1 2.2 2.2v2.6a2.2 2.2 0 0 1-2.2 2.2h-2.6a2.2 2.2 0 0 1-2.2-2.2v-2.6a2.2 2.2 0 0 1 2.2-2.2zM15.95 13.75h2.6a2.2 2.2 0 0 1 2.2 2.2v2.6a2.2 2.2 0 0 1-2.2 2.2h-2.6a2.2 2.2 0 0 1-2.2-2.2v-2.6a2.2 2.2 0 0 1 2.2-2.2z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M15.95 3.25h2.6a2.2 2.2 0 0 1 2.2 2.2v2.6a2.2 2.2 0 0 1-2.2 2.2h-2.6a2.2 2.2 0 0 1-2.2-2.2v-2.6a2.2 2.2 0 0 1 2.2-2.2z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:17.25px 6.75px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  sidebar: {
    name: "sidebar",
    paths: [
      {
        d: "M6.75 3.75h10.5a4 4 0 0 1 4 4v8.5a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-8.5a4 4 0 0 1 4-4z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M7.15 6.75h0.7a1.4 1.4 0 0 1 1.4 1.4v7.7a1.4 1.4 0 0 1-1.4 1.4h-0.7a1.4 1.4 0 0 1-1.4-1.4v-7.7a1.4 1.4 0 0 1 1.4-1.4z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  "sidebar-right": {
    name: "sidebar-right",
    paths: [
      {
        d: "M6.75 3.75h10.5a4 4 0 0 1 4 4v8.5a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-8.5a4 4 0 0 1 4-4z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M16.15 6.75h0.7a1.4 1.4 0 0 1 1.4 1.4v7.7a1.4 1.4 0 0 1-1.4 1.4h-0.7a1.4 1.4 0 0 1-1.4-1.4v-7.7a1.4 1.4 0 0 1 1.4-1.4z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  columns: {
    name: "columns",
    paths: [
      {
        d: "M5.85 3.5h1.8a2.6 2.6 0 0 1 2.6 2.6v11.8a2.6 2.6 0 0 1-2.6 2.6h-1.8a2.6 2.6 0 0 1-2.6-2.6v-11.8a2.6 2.6 0 0 1 2.6-2.6z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M16.35 3.5h1.8a2.6 2.6 0 0 1 2.6 2.6v11.8a2.6 2.6 0 0 1-2.6 2.6h-1.8a2.6 2.6 0 0 1-2.6-2.6v-11.8a2.6 2.6 0 0 1 2.6-2.6z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  notification: {
    name: "notification",
    paths: [
      {
        d: "M12 3.25a6.25 6.25 0 0 1 6.25 6.25c0 3.4 0.9 5 1.75 6.2a1.15 1.15 0 0 1-0.95 1.8H4.95a1.15 1.15 0 0 1-0.95-1.8c0.85-1.2 1.75-2.8 1.75-6.2A6.25 6.25 0 0 1 12 3.25z",
        fill: "var(--culmen-icon-body,none)",
        stroke: "none",
      },
      {
        d: "M18.4 11.73C18.7 13.68 19.36 14.8 20 15.7C20.24 16.05 20.27 16.51 20.07 16.89C19.87 17.26 19.48 17.5 19.05 17.5L4.95 17.5C4.52 17.5 4.13 17.26 3.93 16.89C3.73 16.51 3.76 16.05 4 15.7C4.85 14.5 5.75 12.9 5.75 9.5C5.75 6.05 8.55 3.25 12 3.25C12.07 3.25 12.14 3.25 12.21 3.25",
      },
      { d: "M10 20.75L14 20.75" },
      {
        d: "M14.75 5.75a3 3 0 1 0 6 0 3 3 0 1 0-6 0z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:17.75px 5.75px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  "notification-off": {
    name: "notification-off",
    paths: [
      {
        d: "M12 3a6.4 6.4 0 0 1 6.4 6.4c0 3.4 0.9 5.1 1.75 6.3a1.15 1.15 0 0 1-0.95 1.8H4.8a1.15 1.15 0 0 1-0.95-1.8c0.85-1.2 1.75-2.9 1.75-6.3A6.4 6.4 0 0 1 12 3z",
        fill: "var(--culmen-icon-body,none)",
        stroke: "none",
      },
      {
        d: "M8.42 4.09C9.44 3.4 10.67 3 12 3C15.53 3 18.4 5.87 18.4 9.4C18.4 12.8 19.3 14.5 20.15 15.7C20.25 15.84 20.31 16 20.33 16.16M13.2 17.5L4.8 17.5C4.37 17.5 3.98 17.26 3.78 16.89C3.58 16.51 3.61 16.05 3.85 15.7C4.66 14.55 5.53 12.94 5.6 9.82",
      },
      { d: "M10 20.9L14 20.9" },
      {
        d: "M3.5 3.5l17 17",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  command: {
    name: "command",
    style:
      "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    paths: [
      {
        d: "M9 6.1C9.02 4.9 8.31 3.81 7.21 3.34C6.11 2.87 4.84 3.11 3.98 3.95C3.13 4.79 2.87 6.06 3.32 7.17C3.77 8.28 4.85 9 6.05 9L17.95 9C19.58 9 20.9 7.68 20.9 6.05C20.9 4.42 19.58 3.1 17.95 3.1C16.32 3.1 15 4.42 15 6.05L15 17.95C15 19.58 16.32 20.9 17.95 20.9C19.58 20.9 20.9 19.58 20.9 17.95C20.9 16.32 19.58 15 17.95 15L6.05 15C4.42 15 3.1 16.32 3.1 17.95C3.1 19.58 4.42 20.9 6.05 20.9C7.68 20.9 9 19.58 9 17.95L9 6.1z",
      },
    ],
  },
  swap: {
    name: "swap",
    paths: [
      { d: "M4 7.75L19.75 7.75M16 4L19.75 7.75L16 11.5" },
      {
        d: "M20 16.25H4.25M8 12.5l-3.75 3.75L8 20",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  import: {
    name: "import",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-body,none)",
        stroke: "none",
      },
      {
        d: "M4.5 11.04L4.5 6.25C4.5 4.46 5.96 3 7.75 3L12.85 3C13.65 3 14.41 3.32 14.97 3.88L18.62 7.53C19.18 8.09 19.5 8.85 19.5 9.65L19.5 17.75C19.5 19.54 18.04 21 16.25 21L7.75 21C5.96 21 4.5 19.54 4.5 17.75L4.5 17.03",
      },
      {
        d: "M2.75 14h9.25M8.5 10.25L12.25 14 8.5 17.75",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  export: {
    name: "export",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-body,none)",
        stroke: "none",
      },
      {
        d: "M17.61 20.7C17.2 20.89 16.74 21 16.25 21L7.75 21C5.96 21 4.5 19.54 4.5 17.75L4.5 6.25C4.5 4.46 5.96 3 7.75 3L12.85 3C13.65 3 14.41 3.32 14.97 3.88L18.54 7.45",
      },
      {
        d: "M11.75 14h9.25M17.5 10.25L21.25 14l-3.75 3.75",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  edit: {
    name: "edit",
    paths: [
      { d: "M13.75 20.75L20.75 20.75" },
      {
        d: "M14.6 4.1a2.6 2.6 0 0 1 3.7 0l0.95 0.95a2.6 2.6 0 0 1 0 3.7L9.2 18.8a3 3 0 0 1-1.35 0.78l-3.4 0.82a1.1 1.1 0 0 1-1.33-1.33l0.82-3.4a3 3 0 0 1 0.78-1.35z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  delete: {
    name: "delete",
    paths: [
      {
        d: "M5.4 9.4h13.2l-0.75 8.7a3 3 0 0 1-3 2.75h-5.7a3 3 0 0 1-3-2.75z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M10 13L10 17M14 13L14 17" },
      {
        d: "M3.75 6.25h16.5M8.6 6.25l0.35-1.5a2 2 0 0 1 1.95-1.5h2.2a2 2 0 0 1 1.95 1.5l0.35 1.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:3.75px 6.25px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-0.4px))rotate(calc(var(--culmen-icon-play,0)*-13deg))",
      },
    ],
  },
  copy: {
    name: "copy",
    paths: [
      {
        d: "M6.25 3.25h5.5a3 3 0 0 1 3 3v5.5a3 3 0 0 1-3 3h-5.5a3 3 0 0 1-3-3v-5.5a3 3 0 0 1 3-3z",
        fill: "var(--culmen-icon-body,none)",
        stroke: "none",
      },
      {
        d: "M6.48 14.75L6.25 14.75C4.59 14.75 3.25 13.41 3.25 11.75L3.25 6.25C3.25 4.59 4.59 3.25 6.25 3.25L11.75 3.25C13.41 3.25 14.75 4.59 14.75 6.25L14.75 6.48",
      },
      {
        d: "M12.5 9.5h5.25a3 3 0 0 1 3 3v5.25a3 3 0 0 1-3 3h-5.25a3 3 0 0 1-3-3v-5.25a3 3 0 0 1 3-3z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:15px 15px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  copied: {
    name: "copied",
    paths: [
      {
        d: "M12.5 9.5h5.25a3 3 0 0 1 3 3v5.25a3 3 0 0 1-3 3h-5.25a3 3 0 0 1-3-3v-5.25a3 3 0 0 1 3-3z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M6 14.75C4.48 14.75 3.25 13.52 3.25 12L3.25 6C3.25 4.48 4.48 3.25 6 3.25L12 3.25C13.52 3.25 14.75 4.48 14.75 6",
      },
      {
        d: "M12.8 15.3l1.8 1.8 2.9-3.3",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  cut: {
    name: "cut",
    paths: [
      {
        d: "M3.25 6.25C3.25 7.77 4.48 9 6 9C7.52 9 8.75 7.77 8.75 6.25C8.75 4.73 7.52 3.5 6 3.5C4.48 3.5 3.25 4.73 3.25 6.25zM5.54 15.04C4.24 15.26 3.25 16.39 3.25 17.75C3.25 19.27 4.48 20.5 6 20.5C6.98 20.5 7.84 19.99 8.33 19.21M8.3 7.75L11.1 9.98M16.18 14.05L20.5 17.5",
      },
      {
        d: "M8.3 16.25L20.5 6.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:6px 17.75px;transform:rotate(calc(var(--culmen-icon-play,0)*-14deg))",
      },
    ],
  },
  paste: {
    name: "paste",
    paths: [
      {
        d: "M8 4.25h8a3.75 3.75 0 0 1 3.75 3.75v9.25a3.75 3.75 0 0 1-3.75 3.75h-8a3.75 3.75 0 0 1-3.75-3.75v-9.25a3.75 3.75 0 0 1 3.75-3.75z",
        fill: "var(--culmen-icon-body,none)",
        stroke: "none",
      },
      {
        d: "M18.74 5.43C19.36 6.11 19.75 7.01 19.75 8L19.75 17.25C19.75 19.32 18.07 21 16 21L8 21C5.93 21 4.25 19.32 4.25 17.25L4.25 8C4.25 7.01 4.64 6.11 5.26 5.43",
      },
      {
        d: "M9.95 2.4h4.1a1.7 1.7 0 0 1 1.7 1.7v0.8a1.7 1.7 0 0 1-1.7 1.7h-4.1a1.7 1.7 0 0 1-1.7-1.7v-0.8a1.7 1.7 0 0 1 1.7-1.7z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
      },
    ],
  },
  save: {
    name: "save",
    paths: [
      {
        d: "M7 3.25h7.9a3.75 3.75 0 0 1 2.65 1.1l2.1 2.1a3.75 3.75 0 0 1 1.1 2.65V17A3.75 3.75 0 0 1 17 20.75H7A3.75 3.75 0 0 1 3.25 17V7A3.75 3.75 0 0 1 7 3.25z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M8 7.25L13 7.25" },
      {
        d: "M9.6 14.6a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 1 0-4.8 0z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 14.6px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  download: {
    name: "download",
    paths: [
      {
        d: "M3.75 15.75L3.75 17.25C3.75 19.04 5.21 20.5 7 20.5L17 20.5C18.79 20.5 20.25 19.04 20.25 17.25L20.25 15.75",
      },
      {
        d: "M12 3.25v11M7.6 9.95l4.4 4.4 4.4-4.4",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
      },
    ],
  },
  upload: {
    name: "upload",
    paths: [
      {
        d: "M3.75 15.75L3.75 17.25C3.75 19.04 5.21 20.5 7 20.5L17 20.5C18.79 20.5 20.25 19.04 20.25 17.25L20.25 15.75",
      },
      {
        d: "M12 14.35V3.35M7.6 7.75L12 3.35l4.4 4.4",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  attach: {
    name: "attach",
    style: "transform-origin:12px 12px;transform:rotate(calc(var(--culmen-icon-play,0)*-14deg))",
    paths: [
      {
        d: "M19.9 11.2L12 19.1C10.04 20.99 6.92 20.97 4.99 19.04C3.06 17.11 3.04 13.99 4.93 12.03L13.03 3.93C14.34 2.62 16.46 2.62 17.77 3.93C19.08 5.24 19.08 7.36 17.77 8.67L9.77 16.67C9.1 17.27 8.08 17.24 7.44 16.6C6.8 15.96 6.77 14.94 7.37 14.27L14.47 7.17",
      },
    ],
  },
  print: {
    name: "print",
    paths: [
      {
        d: "M9.25 3.25h5.5a2.25 2.25 0 0 1 2.25 2.25v2.75h-10v-2.75a2.25 2.25 0 0 1 2.25-2.25zM5.75 8.25h12.5a3 3 0 0 1 3 3v3a3 3 0 0 1-3 3h-12.5a3 3 0 0 1-3-3v-3a3 3 0 0 1 3-3z",
        fill: "var(--culmen-icon-body,none)",
        stroke: "none",
      },
      {
        d: "M9.25 3.25L14.75 3.25C15.99 3.25 17 4.26 17 5.5L17 8.25L7 8.25L7 5.5C7 4.26 8.01 3.25 9.25 3.25zM4.49 16.97C3.46 16.5 2.75 15.46 2.75 14.25L2.75 11.25C2.75 9.59 4.09 8.25 5.75 8.25L18.25 8.25C19.91 8.25 21.25 9.59 21.25 11.25L21.25 14.25C21.25 15.46 20.54 16.5 19.51 16.97",
      },
      {
        d: "M9.25 13.75h5.5a1.75 1.75 0 0 1 1.75 1.75v3.5a1.75 1.75 0 0 1-1.75 1.75h-5.5a1.75 1.75 0 0 1-1.75-1.75v-3.5a1.75 1.75 0 0 1 1.75-1.75z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
      },
    ],
  },
  archive: {
    name: "archive",
    paths: [
      {
        d: "M4.75 3.5h14.5a2 2 0 0 1 2 2v1.25a2 2 0 0 1-2 2h-14.5a2 2 0 0 1-2-2v-1.25a2 2 0 0 1 2-2zM4.5 8.75h15v8.25a3.5 3.5 0 0 1-3.5 3.5H8A3.5 3.5 0 0 1 4.5 17z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M9.75 13.25h4.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  folder: {
    name: "folder",
    paths: [
      {
        d: "M2.75 7.5a3.25 3.25 0 0 1 3.25-3.25h2.9a3 3 0 0 1 2.2 0.95l1 1.1a3 3 0 0 0 2.2 0.95H18A3.25 3.25 0 0 1 21.25 10.5v6A3.25 3.25 0 0 1 18 19.75H6A3.25 3.25 0 0 1 2.75 16.5z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M7 15.5h4.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  "folder-open": {
    name: "folder-open",
    paths: [
      {
        d: "M2.75 13.61L2.75 7.25C2.75 6.45 3.07 5.69 3.63 5.13C4.19 4.57 4.95 4.25 5.75 4.25L8.85 4.25C9.68 4.25 10.48 4.59 11.05 5.2L12.05 6.3C12.62 6.91 13.42 7.25 14.25 7.25L16.75 7.25C17.65 7.25 18.45 7.64 19 8.27",
      },
      {
        d: "M6.53 12.33A1.8 1.8 0 0 1 8.18 11.25L19.88 11.25A1.8 1.8 0 0 1 21.54 13.75L19.36 18.9A1.8 1.8 0 0 1 17.71 20L5.94 20A1.8 1.8 0 0 1 4.29 17.48z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
      },
    ],
  },
  "folder-add": {
    name: "folder-add",
    paths: [
      {
        d: "M2.75 7.5a3.25 3.25 0 0 1 3.25-3.25h2.9a3 3 0 0 1 2.2 0.95l1 1.1a3 3 0 0 0 2.2 0.95H18A3.25 3.25 0 0 1 21.25 10.5v6A3.25 3.25 0 0 1 18 19.75H6A3.25 3.25 0 0 1 2.75 16.5z",
        fill: "var(--culmen-icon-body,none)",
        stroke: "none",
      },
      {
        d: "M12.75 19.75L6 19.75C4.21 19.75 2.75 18.29 2.75 16.5L2.75 7.5C2.75 5.71 4.21 4.25 6 4.25L8.9 4.25C9.73 4.25 10.53 4.59 11.1 5.2L12.1 6.3C12.67 6.91 13.47 7.25 14.3 7.25L18 7.25C19.79 7.25 21.25 8.71 21.25 10.5L21.25 14.63",
      },
      {
        d: "M18 14.5v6.2M14.9 17.6h6.2",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:18px 17.6px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  file: {
    name: "file",
    style:
      "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-body,none)",
      },
    ],
  },
  document: {
    name: "document",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M8.5 12h7M8.5 16h4",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  "file-code": {
    name: "file-code",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M10.25 11.25L8 13.6l2.25 2.35M13.75 11.25L16 13.6l-2.25 2.35",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  "file-zip": {
    name: "file-zip",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M12 7.75v1M12 11.75v1M12 15.75v1.25",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  bold: {
    name: "bold",
    style:
      "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    paths: [
      {
        d: "M7 4.25L12.75 4.25C14.85 4.25 16.55 5.95 16.55 8.05C16.55 10.15 14.85 11.85 12.75 11.85L7 11.85L7 4.25zM7 11.85L13.75 11.85C15.93 11.85 17.7 13.62 17.7 15.8C17.7 17.98 15.93 19.75 13.75 19.75L7 19.75L7 11.85z",
      },
    ],
  },
  italic: {
    name: "italic",
    style:
      "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    paths: [{ d: "M10.25 4.25L17.25 4.25M6.75 19.75L13.75 19.75M13.9 4.25L10.1 19.75" }],
  },
  underline: {
    name: "underline",
    paths: [
      { d: "M7 3.5L7 10.25C7 13.01 9.24 15.25 12 15.25C14.76 15.25 17 13.01 17 10.25L17 3.5" },
      {
        d: "M5.5 20h13",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  strikethrough: {
    name: "strikethrough",
    paths: [
      {
        d: "M16.7 7.2C16 5.3 14.3 4.25 12 4.25C9.25 4.25 7.25 5.6 7.25 7.85M7 16.4C7.6 18.5 9.45 19.75 12 19.75C14.95 19.75 17 18.25 17 15.95",
      },
      {
        d: "M3.5 12h17",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  heading: {
    name: "heading",
    style:
      "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    paths: [{ d: "M6 4.25L6 19.75M18 4.25L18 19.75M6 12L18 12" }],
  },
  typography: {
    name: "typography",
    paths: [
      { d: "M4.75 19.5L12 4.25L19.25 19.5" },
      {
        d: "M10.7 14.6h2.6",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  "text-size": {
    name: "text-size",
    paths: [
      { d: "M3 7L3 4.75L14.5 4.75L14.5 7M8.75 4.75L8.75 19.5M6.75 19.5L10.75 19.5" },
      {
        d: "M14.25 12.25h6.75M17.6 12.25v7.25",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:17.6px 19.5px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  "align-left": {
    name: "align-left",
    paths: [
      { d: "M3.5 4.5L20.5 4.5M3.5 14.5L20.5 14.5" },
      {
        d: "M3.5 9.5h9.5M3.5 19.5h9.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  "align-center": {
    name: "align-center",
    paths: [
      { d: "M3.5 4.5L20.5 4.5M3.5 14.5L20.5 14.5" },
      {
        d: "M7.25 9.5h9.5M7.25 19.5h9.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  "align-right": {
    name: "align-right",
    paths: [
      { d: "M3.5 4.5L20.5 4.5M3.5 14.5L20.5 14.5" },
      {
        d: "M11 9.5h9.5M11 19.5h9.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  "align-justified": {
    name: "align-justified",
    paths: [
      { d: "M3.5 4.5L20.5 4.5M3.5 14.5L20.5 14.5" },
      {
        d: "M3.5 9.5h17M3.5 19.5h17",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  "indent-increase": {
    name: "indent-increase",
    paths: [
      { d: "M3.5 5L20.5 5M12 12L20.5 12M3.5 19L20.5 19" },
      {
        d: "M3.75 9l3 3-3 3",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  "indent-decrease": {
    name: "indent-decrease",
    paths: [
      { d: "M3.5 5L20.5 5M12 12L20.5 12M3.5 19L20.5 19" },
      {
        d: "M6.75 9l-3 3 3 3",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  "list-numbers": {
    name: "list-numbers",
    paths: [
      { d: "M11.5 7L20.5 7M11.5 17L20.5 17" },
      {
        d: "M3.75 5.3L5.5 4v6M3.6 15.5a1.6 1.6 0 1 1 2.75 1.15L3.6 20h3.2",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  quote: {
    name: "quote",
    paths: [
      {
        d: "M3 8a2.25 2.25 0 0 1 2.25-2.25H7.75A2.25 2.25 0 0 1 10 8v4.25a6 6 0 0 1-4.7 5.85 0.8 0.8 0 0 1-0.95-0.8V13.5H4.5A1.5 1.5 0 0 1 3 12z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M14 8a2.25 2.25 0 0 1 2.25-2.25H18.75A2.25 2.25 0 0 1 21 8v4.25a6 6 0 0 1-4.7 5.85 0.8 0.8 0 0 1-0.95-0.8V13.5H15.5A1.5 1.5 0 0 1 14 12z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:17.5px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  notes: {
    name: "notes",
    paths: [
      {
        d: "M7 3.25h10A3.75 3.75 0 0 1 20.75 7v7.1a2 2 0 0 1-0.6 1.4l-4.65 4.65a2 2 0 0 1-1.4 0.6H7A3.75 3.75 0 0 1 3.25 17V7A3.75 3.75 0 0 1 7 3.25z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M8 8.5h8M8 12.75h3.75",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  book: {
    name: "book",
    paths: [
      {
        d: "M12 6.2c-1.9-1.5-4.6-2.2-8-2.2a1.25 1.25 0 0 0-1.25 1.25v11.5A1.25 1.25 0 0 0 4 18c3.4 0 6.1 0.7 8 2.2zM12 6.2c1.9-1.5 4.6-2.2 8-2.2a1.25 1.25 0 0 1 1.25 1.25v11.5A1.25 1.25 0 0 1 20 18c-3.4 0-6.1 0.7-8 2.2z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M15.4 9.5c0.75-0.25 1.6-0.45 2.5-0.55M15.4 13.4c0.75-0.25 1.6-0.45 2.5-0.55",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  news: {
    name: "news",
    paths: [
      {
        d: "M6.75 4h10.5a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-8a4 4 0 0 1 4-4z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M14 8.5L17.75 8.5M14 12L17.75 12M6.5 16.25L17.75 16.25" },
      {
        d: "M7.4 7.35h1.9a1.3 1.3 0 0 1 1.3 1.3v1.5a1.3 1.3 0 0 1-1.3 1.3h-1.9a1.3 1.3 0 0 1-1.3-1.3v-1.5a1.3 1.3 0 0 1 1.3-1.3z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:8.3px 9.4px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  "clipboard-list": {
    name: "clipboard-list",
    paths: [
      {
        d: "M8 3.5h8a3.75 3.75 0 0 1 3.75 3.75v10a3.75 3.75 0 0 1-3.75 3.75h-8a3.75 3.75 0 0 1-3.75-3.75v-10a3.75 3.75 0 0 1 3.75-3.75z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M9.75 7L14.25 7" },
      {
        d: "M8.25 11.75h7.5M8.25 16h4",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  crop: {
    name: "crop",
    paths: [
      { d: "M7 2.75L7 3.92M7 10.02L7 14C7 15.66 8.34 17 10 17L13.98 17M20.08 17L21.25 17" },
      {
        d: "M2.75 7H14a3 3 0 0 1 3 3v11.25",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  rotate: {
    name: "rotate",
    paths: [
      {
        d: "M5.8 11.75h3.65a2.8 2.8 0 0 1 2.8 2.8v3.65a2.8 2.8 0 0 1-2.8 2.8h-3.65a2.8 2.8 0 0 1-2.8-2.8v-3.65a2.8 2.8 0 0 1 2.8-2.8z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M9.5 4h2.75a6 6 0 0 1 6 6v3.75M15 10.75l3.25 3.25 3.25-3.25",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  palette: {
    name: "palette",
    paths: [
      {
        d: "M12 2.75a9.25 9.25 0 0 0 0 18.5c1.55 0 2.4-1 2.4-2.15 0-1.35-1-1.75-1-2.95 0-1.15 0.95-1.9 2.2-1.9h2.2a3.45 3.45 0 0 0 3.45-3.6c0-4.55-4.1-7.9-9.25-7.9z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M5.95 11.6a1.45 1.45 0 1 0 2.9 0 1.45 1.45 0 1 0-2.9 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
      {
        d: "M8.65 7.5a1.45 1.45 0 1 0 2.9 0 1.45 1.45 0 1 0-2.9 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
      {
        d: "M13.45 7.6a1.45 1.45 0 1 0 2.9 0 1.45 1.45 0 1 0-2.9 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  theme: {
    name: "theme",
    paths: [
      {
        d: "M5.45 3h9.6a2.2 2.2 0 0 1 2.2 2.2v1.35a2.2 2.2 0 0 1-2.2 2.2h-9.6a2.2 2.2 0 0 1-2.2-2.2v-1.35a2.2 2.2 0 0 1 2.2-2.2z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M17.25 5.9L18.5 5.9C19.6 5.9 20.5 6.8 20.5 7.9L20.5 9.15C20.5 10.25 19.6 11.15 18.5 11.15L13.25 11.15C12.61 11.15 12.08 11.62 12 12.25",
      },
      {
        d: "M11.55 15.25h0.9a1.4 1.4 0 0 1 1.4 1.4v2.8a1.4 1.4 0 0 1-1.4 1.4h-0.9a1.4 1.4 0 0 1-1.4-1.4v-2.8a1.4 1.4 0 0 1 1.4-1.4z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
      },
    ],
  },
  contrast: {
    name: "contrast",
    paths: [
      {
        d: "M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M12.4 6.3a0.9 0.9 0 0 1 1-0.9 6.75 6.75 0 0 1 0 13.2 0.9 0.9 0 0 1-1-0.9z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:14px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  template: {
    name: "template",
    paths: [
      {
        d: "M5.65 3.25h12.7a2.4 2.4 0 0 1 2.4 2.4v1.2a2.4 2.4 0 0 1-2.4 2.4h-12.7a2.4 2.4 0 0 1-2.4-2.4v-1.2a2.4 2.4 0 0 1 2.4-2.4zM5.45 12.75h2.6a2.2 2.2 0 0 1 2.2 2.2v3.6a2.2 2.2 0 0 1-2.2 2.2h-2.6a2.2 2.2 0 0 1-2.2-2.2v-3.6a2.2 2.2 0 0 1 2.2-2.2z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M15.95 12.75h2.6a2.2 2.2 0 0 1 2.2 2.2v3.6a2.2 2.2 0 0 1-2.2 2.2h-2.6a2.2 2.2 0 0 1-2.2-2.2v-3.6a2.2 2.2 0 0 1 2.2-2.2z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:17.25px 16.75px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  signature: {
    name: "signature",
    paths: [
      { d: "M3 20.25L21 20.25" },
      {
        d: "M3.5 15c3.4-1.9 7-7.4 6.1-9.9-0.75-1.9-3.1 0.4-2.75 4.6 0.3 3.7 2.1 6.1 3.7 5.1 1.3-0.8 1.5-3.1 2.7-3.1s0.6 2.7 2.1 2.7c1.3 0 2-1 5.1-1",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  draft: {
    name: "draft",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M8.75 14.9c1-2 2.1-2 2.7-0.7s1.7 1.3 3.7-0.6",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  "comment-resolved": {
    name: "comment-resolved",
    paths: [
      {
        d: "M12 3.5c5.1 0 9.25 3.45 9.25 7.9S17.1 19.3 12 19.3c-1 0-2-0.13-2.9-0.38L5.3 20.7a0.85 0.85 0 0 1-1.2-0.9l0.5-3.1a7.3 7.3 0 0 1-1.85-5.3C2.75 6.95 6.9 3.5 12 3.5z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M8.1 11.3l2.6 2.6 5.1-5.7",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  version: {
    name: "version",
    paths: [
      {
        d: "M12.95 3.25h4.85a3.2 3.2 0 0 1 3.2 3.2v11.1a3.2 3.2 0 0 1-3.2 3.2h-4.85a3.2 3.2 0 0 1-3.2-3.2v-11.1a3.2 3.2 0 0 1 3.2-3.2z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M6.1 5.75v12.5M2.75 8.5v7",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  agent: {
    name: "agent",
    paths: [
      {
        d: "M8.25 7.25h7.5a4.75 4.75 0 0 1 4.75 4.75v3.75a4.75 4.75 0 0 1-4.75 4.75h-7.5a4.75 4.75 0 0 1-4.75-4.75v-3.75a4.75 4.75 0 0 1 4.75-4.75z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M12 2.75L12 4.35" },
      {
        d: "M9 12.6v2.4M15 12.6v2.4",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 13.8px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0),calc(1 + var(--culmen-icon-play,0)*-0.85))",
      },
    ],
  },
  agents: {
    name: "agents",
    paths: [
      {
        d: "M6.5 8.75h5.75a3.75 3.75 0 0 1 3.75 3.75v4a3.75 3.75 0 0 1-3.75 3.75h-5.75a3.75 3.75 0 0 1-3.75-3.75v-4a3.75 3.75 0 0 1 3.75-3.75z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M9.4 5L9.4 5.75M13.25 3.75L17.5 3.75C19.57 3.75 21.25 5.43 21.25 7.5L21.25 13.5C21.24 14.88 20.47 16.15 19.25 16.8",
      },
      {
        d: "M7.25 13.5v2M11.5 13.5v2",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:9.4px 14.5px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0),calc(1 + var(--culmen-icon-play,0)*-0.85))",
      },
    ],
  },
  generate: {
    name: "generate",
    paths: [
      {
        d: "M9.6 5.9a1.2 1.2 0 0 1 2.3 0c0.9 3.7 2.3 5.1 6 6a1.2 1.2 0 0 1 0 2.3c-3.7 0.9-5.1 2.3-6 6a1.2 1.2 0 0 1-2.3 0c-0.9-3.7-2.3-5.1-6-6a1.2 1.2 0 0 1 0-2.3c3.7-0.9 5.1-2.3 6-6z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M18.6 2.75v4.6M16.3 5.05h4.6",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:18.6px 5.05px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  "auto-fix": {
    name: "auto-fix",
    paths: [
      { d: "M3.75 20.25L13 11" },
      {
        d: "M16.53 3.49A0.5 0.5 0 0 1 17.47 3.49L18.2 5.61A0.3 0.3 0 0 0 18.39 5.8L20.51 6.53A0.5 0.5 0 0 1 20.51 7.47L18.39 8.2A0.3 0.3 0 0 0 18.2 8.39L17.47 10.51A0.5 0.5 0 0 1 16.53 10.51L15.8 8.39A0.3 0.3 0 0 0 15.61 8.2L13.49 7.47A0.5 0.5 0 0 1 13.49 6.53L15.61 5.8A0.3 0.3 0 0 0 15.8 5.61z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:17px 7px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
      {
        d: "M6.03 5.29A0.5 0.5 0 0 1 6.97 5.29L7.11 5.7A0.3 0.3 0 0 0 7.3 5.89L7.71 6.03A0.5 0.5 0 0 1 7.71 6.97L7.3 7.11A0.3 0.3 0 0 0 7.11 7.3L6.97 7.71A0.5 0.5 0 0 1 6.03 7.71L5.89 7.3A0.3 0.3 0 0 0 5.7 7.11L5.29 6.97A0.5 0.5 0 0 1 5.29 6.03L5.7 5.89A0.3 0.3 0 0 0 5.89 5.7z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:17px 7px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  reasoning: {
    name: "reasoning",
    paths: [
      {
        d: "M7.75 15.75a4.75 4.75 0 0 1-1.1-9.35 5.75 5.75 0 0 1 10.9-0.2 4.85 4.85 0 0 1-1.05 9.55z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M7.2 19.65a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
      {
        d: "M3.9 20.9a1.1 1.1 0 1 0 2.2 0 1.1 1.1 0 1 0-2.2 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  idea: {
    name: "idea",
    paths: [
      {
        d: "M12 2.75a6.9 6.9 0 0 0-4 12.5c0.75 0.55 1.2 1.2 1.2 1.9h5.6c0-0.7 0.45-1.35 1.2-1.9a6.9 6.9 0 0 0-4-12.5z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M10 20.9h4",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  plan: {
    name: "plan",
    paths: [
      {
        d: "M3.35 12.25a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 1 0 -3.8 0zM3.35 19a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 1 0 -3.8 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M11.25 5L20.75 5M11.25 12.25L20.75 12.25M11.25 19L17.25 19" },
      {
        d: "M3 5.2l1.7 1.7 3.2-3.8",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  run: {
    name: "run",
    paths: [
      { d: "M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0z", fill: "var(--culmen-icon-body,none)" },
      {
        d: "M10 8.9v6.2a0.85 0.85 0 0 0 1.3 0.72l4.9-3.1a0.85 0.85 0 0 0 0-1.44l-4.9-3.1a0.85 0.85 0 0 0-1.3 0.72z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12.5px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  approval: {
    name: "approval",
    paths: [
      {
        d: "M12 2.9c0.35 0 0.7 0.08 1 0.25l5.6 2.5A2.4 2.4 0 0 1 20 7.85c0.1 6-2.2 10.65-7 13a2.2 2.2 0 0 1-2 0C6.2 18.5 3.9 13.85 4 7.85a2.4 2.4 0 0 1 1.4-2.2l5.6-2.5c0.3-0.17 0.65-0.25 1-0.25z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M8.4 12.1l2.5 2.5 4.7-5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  rejection: {
    name: "rejection",
    paths: [
      {
        d: "M12 2.9c0.35 0 0.7 0.08 1 0.25l5.6 2.5A2.4 2.4 0 0 1 20 7.85c0.1 6-2.2 10.65-7 13a2.2 2.2 0 0 1-2 0C6.2 18.5 3.9 13.85 4 7.85a2.4 2.4 0 0 1 1.4-2.2l5.6-2.5c0.3-0.17 0.65-0.25 1-0.25z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M9.4 9.1l5.2 5.2M14.6 9.1l-5.2 5.2",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  checkpoint: {
    name: "checkpoint",
    paths: [
      {
        d: "M6 2.75L6 5.75M6 18.25L6 21.25M20.75 17.5L20.75 15.5C20.75 13.57 19.18 12 17.25 12L12.5 12M15.7 8.8L12.4 12L15.7 15.2",
      },
      {
        d: "M2.9 12a3.1 3.1 0 1 0 6.2 0 3.1 3.1 0 1 0-6.2 0z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:6px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  handoff: {
    name: "handoff",
    paths: [
      {
        d: "M2.5 16.25a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0zM16.55 12.75h2.4a2.3 2.3 0 0 1 2.3 2.3v2.4a2.3 2.3 0 0 1-2.3 2.3h-2.4a2.3 2.3 0 0 1-2.3-2.3v-2.4a2.3 2.3 0 0 1 2.3-2.3z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M5.75 8.9a6.4 6.4 0 0 1 11.6-1.6M18 3.4v4.35h-4.35",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  memory: {
    name: "memory",
    paths: [
      {
        d: "M5.35 5.75h13.3a2.6 2.6 0 0 1 2.6 2.6v4.8a2.6 2.6 0 0 1-2.6 2.6h-13.3a2.6 2.6 0 0 1-2.6-2.6v-4.8a2.6 2.6 0 0 1 2.6-2.6z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M7 18.75L7 20.25M12 18.75L12 20.25M17 18.75L17 20.25" },
      {
        d: "M7.5 9h2.2a1.1 1.1 0 0 1 1.1 1.1v1.3a1.1 1.1 0 0 1-1.1 1.1h-2.2a1.1 1.1 0 0 1-1.1-1.1v-1.3a1.1 1.1 0 0 1 1.1-1.1z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  tool: {
    name: "tool",
    style: "transform-origin:12px 12px;transform:rotate(calc(var(--culmen-icon-play,0)*-14deg))",
    paths: [
      {
        d: "M14.4 3.35a5.7 5.7 0 0 1 2.2-0.2c0.75 0.05 1 0.9 0.5 1.4L15 6.7V9h2.3l2.15-2.1c0.5-0.5 1.35-0.25 1.4 0.5a5.7 5.7 0 0 1-7.5 5.9l-5.9 6.6a2.6 2.6 0 0 1-3.7-3.7l6.6-5.9a5.7 5.7 0 0 1 4.05-6.95z",
        stroke: "var(--culmen-icon-peak,currentColor)",
      },
    ],
  },
  replay: {
    name: "replay",
    paths: [
      {
        d: "M5 7.4C7.25 3.84 11.79 2.51 15.62 4.27C19.44 6.04 21.36 10.36 20.12 14.38C18.87 18.4 14.84 20.88 10.69 20.18C6.54 19.48 3.55 15.81 3.7 11.6M4.2 3.4L4.2 7.8L8.1 7.8",
      },
      {
        d: "M10.9 9.6v5a0.75 0.75 0 0 0 1.15 0.63l3.9-2.5a0.75 0.75 0 0 0 0-1.26l-3.9-2.5a0.75 0.75 0 0 0-1.15 0.63z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:13px 12.1px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  workflow: {
    name: "workflow",
    paths: [
      {
        d: "M4.85 9.1h1.55a2.1 2.1 0 0 1 2.1 2.1v1.6a2.1 2.1 0 0 1 -2.1 2.1h-1.55a2.1 2.1 0 0 1 -2.1 -2.1v-1.6a2.1 2.1 0 0 1 2.1 -2.1z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M8.5 12L11.5 12M12.4 6.1C12.16 6.1 11.93 6.19 11.76 6.36C11.59 6.53 11.5 6.76 11.5 7L11.5 17C11.5 17.5 11.9 17.9 12.4 17.9",
      },
      {
        d: "M17.6 3.25h1.7a2 2 0 0 1 2 2v1.7a2 2 0 0 1 -2 2h-1.7a2 2 0 0 1 -2 -2v-1.7a2 2 0 0 1 2 -2z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:18.4px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
      {
        d: "M17.6 15.05h1.7a2 2 0 0 1 2 2v1.7a2 2 0 0 1 -2 2h-1.7a2 2 0 0 1 -2 -2v-1.7a2 2 0 0 1 2 -2z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:18.4px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  trigger: {
    name: "trigger",
    paths: [
      {
        d: "M7.75 3.25h8.5a4.5 4.5 0 0 1 4.5 4.5v8.5a4.5 4.5 0 0 1-4.5 4.5h-8.5a4.5 4.5 0 0 1-4.5-4.5v-8.5a4.5 4.5 0 0 1 4.5-4.5z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M12.78 8.72A0.72 0.72 0 0 0 11.5 8.25L8.72 11.92A0.72 0.72 0 0 0 9.3 13.06L11.05 13.06A0.27 0.27 0 0 1 11.31 13.35L11.22 15.28A0.72 0.72 0 0 0 12.5 15.75L15.28 12.08A0.72 0.72 0 0 0 14.7 10.94L12.95 10.94A0.27 0.27 0 0 1 12.69 10.65z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  prompt: {
    name: "prompt",
    paths: [
      {
        d: "M6.75 5.5h10.5a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-5a4 4 0 0 1 4-4z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M11 12L17 12" },
      {
        d: "M7.25 9.75v4.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  model: {
    name: "model",
    paths: [
      {
        d: "M3 5.75a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0zM3 18.25a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M7.6 7.1L12.33 9.86M12.33 14.14L7.6 16.9M5.5 8.25L5.5 15.75" },
      {
        d: "M15 12a2.9 2.9 0 1 0 5.8 0 2.9 2.9 0 1 0-5.8 0z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:17.9px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  context: {
    name: "context",
    paths: [
      {
        d: "M7.5 3.5L6.5 3.5C4.84 3.5 3.5 4.84 3.5 6.5L3.5 17.5C3.5 19.16 4.84 20.5 6.5 20.5L7.5 20.5M16.5 3.5L17.5 3.5C19.16 3.5 20.5 4.84 20.5 6.5L20.5 17.5C20.5 19.16 19.16 20.5 17.5 20.5L16.5 20.5",
      },
      {
        d: "M8.5 9.5h7M8.5 14.5h4.25",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  knowledge: {
    name: "knowledge",
    paths: [
      {
        d: "M7.25 2.9h10.5a2 2 0 0 1 2 2v14.2a2 2 0 0 1-2 2H7.25a3 3 0 0 1-3-3V5.9a3 3 0 0 1 3-3z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M8 17.4L16 17.4" },
      {
        d: "M11.53 6.49A0.5 0.5 0 0 1 12.47 6.49L13.1 8.32A0.3 0.3 0 0 0 13.28 8.5L15.11 9.13A0.5 0.5 0 0 1 15.11 10.07L13.28 10.7A0.3 0.3 0 0 0 13.1 10.88L12.47 12.71A0.5 0.5 0 0 1 11.53 12.71L10.9 10.88A0.3 0.3 0 0 0 10.72 10.7L8.89 10.07A0.5 0.5 0 0 1 8.89 9.13L10.72 8.5A0.3 0.3 0 0 0 10.9 8.32z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 9.6px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  source: {
    name: "source",
    paths: [
      { d: "M3.25 7.25L12 7.25M3.25 13L20.75 13M3.25 18.75L14.75 18.75" },
      {
        d: "M15.3 6.75a2.7 2.7 0 1 0 5.4 0 2.7 2.7 0 1 0 -5.4 0z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:18px 6.75px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  citation: {
    name: "citation",
    paths: [
      {
        d: "M8 3.75L6 3.75C4.76 3.75 3.75 4.76 3.75 6L3.75 18C3.75 19.24 4.76 20.25 6 20.25L8 20.25M16 3.75L18 3.75C19.24 3.75 20.25 4.76 20.25 6L20.25 18C20.25 19.24 19.24 20.25 18 20.25L16 20.25",
      },
      {
        d: "M9.75 9.75L12.5 8v8.25",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  evaluate: {
    name: "evaluate",
    paths: [
      { d: "M13 6.75L20.5 6.75M13 17.25L20.5 17.25M4 14.9L8.6 19.5M8.6 14.9L4 19.5" },
      {
        d: "M3.5 7.1l2 2 4-4.6",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  guardrail: {
    name: "guardrail",
    paths: [
      {
        d: "M5.35 5.25h13.3a2.6 2.6 0 0 1 2.6 2.6v3.3a2.6 2.6 0 0 1 -2.6 2.6h-13.3a2.6 2.6 0 0 1 -2.6 -2.6v-3.3a2.6 2.6 0 0 1 2.6 -2.6z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M6.75 16.63L6.75 19.5M17.25 13.75L17.25 19.5" },
      {
        d: "M7.6 13.75l3.1-8.5M13.3 13.75l3.1-8.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  budget: {
    name: "budget",
    paths: [
      {
        d: "M14.7 9.7C14.4 8.6 13.35 8 12 8C10.4 8 9.25 8.8 9.25 10C9.25 13 14.75 11.3 14.75 14.2C14.75 15.4 13.6 16.2 12 16.2C10.65 16.2 9.6 15.6 9.3 14.5M12 6.3L12 8M12 16.2L12 17.9M2.84 13.29C2.67 12.11 2.73 10.91 3.02 9.76M3.99 7.37C4.59 6.34 5.37 5.44 6.31 4.71",
      },
      {
        d: "M12 2.75A9.25 9.25 0 1 1 4.71 17.69",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  artifact: {
    name: "artifact",
    paths: [
      {
        d: "M6.75 3.5h10.5a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-9a4 4 0 0 1 4-4z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M6.25 7.25L8.75 7.25" },
      {
        d: "M12.93 9.39A0.5 0.5 0 0 1 13.87 9.39L14.6 11.51A0.3 0.3 0 0 0 14.79 11.7L16.91 12.43A0.5 0.5 0 0 1 16.91 13.37L14.79 14.1A0.3 0.3 0 0 0 14.6 14.29L13.87 16.41A0.5 0.5 0 0 1 12.93 16.41L12.2 14.29A0.3 0.3 0 0 0 12.01 14.1L9.89 13.37A0.5 0.5 0 0 1 9.89 12.43L12.01 11.7A0.3 0.3 0 0 0 12.2 11.51z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:13.4px 12.9px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  skill: {
    name: "skill",
    paths: [
      {
        d: "M3.25 9A2 2 0 0 1 5.25 7h2.9a2.65 2.65 0 1 1 4.7 0h2.9a2 2 0 0 1 2 2v2.4a2.65 2.65 0 1 1 0 4.7v2.65a2 2 0 0 1-2 2H5.25a2 2 0 0 1-2-2z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M7.75 14l2 2 3.75-4.2",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  queue: {
    name: "queue",
    paths: [
      { d: "M4.1 13.75L19.9 13.75M4.1 19L19.9 19" },
      {
        d: "M5.65 3.75h12.7a2.4 2.4 0 0 1 2.4 2.4v0.7a2.4 2.4 0 0 1-2.4 2.4h-12.7a2.4 2.4 0 0 1-2.4-2.4v-0.7a2.4 2.4 0 0 1 2.4-2.4z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  takeover: {
    name: "takeover",
    paths: [
      {
        d: "M2.75 19.4a5.7 5.4 0 0 1 11.4 0 0.85 0.85 0 0 1-0.85 0.85H3.6a0.85 0.85 0 0 1-0.85-0.85zM4.9 7.4a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M21.25 10h-5.5M18.75 7l-3 3 3 3",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  instant: {
    name: "instant",
    paths: [
      {
        d: "M13.34 6.21A1.15 1.15 0 0 0 11.28 5.46L6.36 11.97A1.15 1.15 0 0 0 7.27 13.8L10.46 13.8A0.39 0.39 0 0 1 10.84 14.21L10.66 17.79A1.15 1.15 0 0 0 12.72 18.54L17.64 12.03A1.15 1.15 0 0 0 16.73 10.2L13.54 10.2A0.39 0.39 0 0 1 13.16 9.79z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  message: {
    name: "message",
    paths: [
      {
        d: "M12 3.5c5.1 0 9.25 3.45 9.25 7.9S17.1 19.3 12 19.3c-1 0-2-0.13-2.9-0.38L5.3 20.7a0.85 0.85 0 0 1-1.2-0.9l0.5-3.1a7.3 7.3 0 0 1-1.85-5.3C2.75 6.95 6.9 3.5 12 3.5z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M6.65 11.4a1.35 1.35 0 1 0 2.7 0 1.35 1.35 0 1 0-2.7 0zM10.65 11.4a1.35 1.35 0 1 0 2.7 0 1.35 1.35 0 1 0-2.7 0zM14.65 11.4a1.35 1.35 0 1 0 2.7 0 1.35 1.35 0 1 0-2.7 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  conversation: {
    name: "conversation",
    paths: [
      {
        d: "M6.25 3.25h6.5A3.5 3.5 0 0 1 16.25 6.75v2.5a3.5 3.5 0 0 1-3.5 3.5H8.1l-2.7 2.2a0.75 0.75 0 0 1-1.2-0.6V12.3a3.5 3.5 0 0 1-1.45-2.85v-2.7a3.5 3.5 0 0 1 3.5-3.5z",
        fill: "var(--culmen-icon-body,none)",
        stroke: "none",
      },
      {
        d: "M7.43 13.3L5.4 14.95C5.17 15.12 4.87 15.15 4.61 15.02C4.36 14.89 4.2 14.63 4.2 14.35L4.2 12.3C3.29 11.64 2.75 10.58 2.75 9.45L2.75 6.75C2.75 4.82 4.32 3.25 6.25 3.25L12.75 3.25C14.68 3.25 16.25 4.82 16.25 6.75L16.25 9.25",
      },
      {
        d: "M13.25 12.25h4.75a3.25 3.25 0 0 1 3.25 3.25v1.1a3.25 3.25 0 0 1-1.4 2.7v1.3a0.7 0.7 0 0 1-1.15 0.55l-1.6-1.3h-3.85a3.25 3.25 0 0 1-3.25-3.25v-1.1a3.25 3.25 0 0 1 3.25-3.25z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:15.5px 16px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  comment: {
    name: "comment",
    paths: [
      {
        d: "M7 3.5h10a4.25 4.25 0 0 1 4.25 4.25v5.5A4.25 4.25 0 0 1 17 17.5h-4.3l-4.1 3.2a0.9 0.9 0 0 1-1.45-0.7v-2.5H7a4.25 4.25 0 0 1-4.25-4.25v-5.5A4.25 4.25 0 0 1 7 3.5z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M7.5 8.5h9M7.5 12.5h4.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  mention: {
    name: "mention",
    paths: [
      {
        d: "M17.51 15.82C17.82 15.94 18.15 16 18.5 16C20.02 16 21.25 14.77 21.25 13.25L21.25 12C21.25 7.71 18.3 3.98 14.13 3C9.95 2.01 5.65 4.03 3.73 7.86C1.81 11.7 2.78 16.35 6.07 19.1C9.37 21.85 14.12 21.97 17.55 19.4",
      },
      {
        d: "M8.25 12a3.75 3.75 0 1 0 7.5 0 3.75 3.75 0 1 0-7.5 0z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  channel: {
    name: "channel",
    paths: [
      { d: "M9.75 4L7.25 20M16.75 4l-2.5 16" },
      {
        d: "M4.5 9h15.75M3.75 15h15.75",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  send: {
    name: "send",
    style:
      "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*1.5px),calc(var(--culmen-icon-play,0)*-1.5px))",
    paths: [
      {
        d: "M20.9 4.35L15.2 19.9a1.35 1.35 0 0 1-2.5 0.1L9.75 14.25 4 11.3a1.35 1.35 0 0 1 0.1-2.5L19.65 3.1a0.98 0.98 0 0 1 1.25 1.25z",
        fill: "var(--culmen-icon-body,none)",
        stroke: "none",
      },
      {
        d: "M7.59 13.14L4 11.3C3.5 11.07 3.19 10.57 3.21 10.02C3.23 9.47 3.58 8.99 4.1 8.8L19.65 3.1C20.01 2.97 20.4 3.06 20.67 3.33C20.94 3.6 21.03 3.99 20.9 4.35L15.2 19.9C15.01 20.42 14.53 20.77 13.98 20.79C13.43 20.81 12.93 20.5 12.7 20L10.86 16.41",
      },
      { d: "M10.6 13.4l4-4", stroke: "var(--culmen-icon-peak,currentColor)" },
    ],
  },
  reply: {
    name: "reply",
    style:
      "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    paths: [
      {
        d: "M9 4.75L3.5 10.25L9 15.75M3.75 10.25L13.5 10.25C17.37 10.25 20.5 13.38 20.5 17.25L20.5 18.75",
      },
    ],
  },
  forward: {
    name: "forward",
    style:
      "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    paths: [
      {
        d: "M15 4.75L20.5 10.25L15 15.75M20.25 10.25L10.5 10.25C6.63 10.25 3.5 13.38 3.5 17.25L3.5 18.75",
      },
    ],
  },
  mail: {
    name: "mail",
    paths: [
      {
        d: "M6.5 4.75h11a3.75 3.75 0 0 1 3.75 3.75v7a3.75 3.75 0 0 1-3.75 3.75h-11a3.75 3.75 0 0 1-3.75-3.75v-7a3.75 3.75 0 0 1 3.75-3.75z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M7 9.6l3.35 2.6a2.7 2.7 0 0 0 3.3 0L17 9.6",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
      },
    ],
  },
  "mail-open": {
    name: "mail-open",
    paths: [
      {
        d: "M2.75 9.9a3 3 0 0 1 1.4-2.55l6.2-3.9a3.1 3.1 0 0 1 3.3 0l6.2 3.9a3 3 0 0 1 1.4 2.55v7.35a3.5 3.5 0 0 1-3.5 3.5H6.25a3.5 3.5 0 0 1-3.5-3.5z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M7 12.3l3.4 2.4a2.8 2.8 0 0 0 3.2 0l3.4-2.4",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  inbox: {
    name: "inbox",
    paths: [
      {
        d: "M7.25 3.5h9.5a4.25 4.25 0 0 1 4.25 4.25v8.5a4.25 4.25 0 0 1-4.25 4.25h-9.5a4.25 4.25 0 0 1-4.25-4.25v-8.5a4.25 4.25 0 0 1 4.25-4.25z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M6.5 13.25h2.1l1.4 2.4h4l1.4-2.4h2.1",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  person: {
    name: "person",
    paths: [
      {
        d: "M4.25 20a7.75 6.25 0 0 1 15.5 0 0.9 0.9 0 0 1-0.9 0.9H5.15a0.9 0.9 0 0 1-0.9-0.9z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M8.15 6.75a3.85 3.85 0 1 0 7.7 0 3.85 3.85 0 1 0-7.7 0z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1px))",
      },
    ],
  },
  people: {
    name: "people",
    paths: [
      {
        d: "M2.75 19.6a6 5.4 0 0 1 12 0 0.85 0.85 0 0 1-0.85 0.85H3.6a0.85 0.85 0 0 1-0.85-0.85zM5.35 7.75a3.4 3.4 0 1 0 6.8 0 3.4 3.4 0 1 0-6.8 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M16.1 4.6a3.4 3.4 0 0 1 0 6.3M18 14.9a6 6 0 0 1 3 4.6",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  "person-add": {
    name: "person-add",
    paths: [
      {
        d: "M2.75 19.4a6 5.4 0 0 1 12 0 0.85 0.85 0 0 1-0.85 0.85H3.6a0.85 0.85 0 0 1-0.85-0.85zM5.25 7.4a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M18.25 7.25v6M15.25 10.25h6",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:18.25px 10.25px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  "person-check": {
    name: "person-check",
    paths: [
      {
        d: "M2.75 19.4a6 5.4 0 0 1 12 0 0.85 0.85 0 0 1-0.85 0.85H3.6a0.85 0.85 0 0 1-0.85-0.85zM5.25 7.4a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M15.4 10.5l2 2 3.85-4.3",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  "person-remove": {
    name: "person-remove",
    paths: [
      {
        d: "M2.75 19.4a6 5.4 0 0 1 12 0 0.85 0.85 0 0 1-0.85 0.85H3.6a0.85 0.85 0 0 1-0.85-0.85zM5.25 7.4a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M16 8.1l4.4 4.4M20.4 8.1L16 12.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:18.25px 10.25px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  account: {
    name: "account",
    paths: [
      {
        d: "M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M9.6 9.2a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 1 0 -4.8 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1px))",
      },
      {
        d: "M7.9 16.75a4.1 3.3 0 0 1 8.2 0 0.75 0.75 0 0 1-0.75 0.75h-6.7a0.75 0.75 0 0 1-0.75-0.75z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1px))",
      },
    ],
  },
  identity: {
    name: "identity",
    paths: [
      {
        d: "M6.75 4.5h10.5a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-7a4 4 0 0 1 4-4z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M14.25 10L17.75 10M14.25 14L17.75 14" },
      {
        d: "M7 9.2a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0 -3.4 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1px))",
      },
      {
        d: "M5.7 15a3 2 0 0 1 6 0 0.7 0.7 0 0 1-0.7 0.7h-4.600a0.7 0.7 0 0 1-0.7-0.7z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1px))",
      },
    ],
  },
  team: {
    name: "team",
    paths: [
      {
        d: "M6.4 19.6a5.6 5 0 0 1 11.2 0 0.85 0.85 0 0 1-0.85 0.85h-9.5a0.85 0.85 0 0 1-0.85-0.85z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M5.4 5.6C4.23 5.84 3.4 6.86 3.4 8.05C3.4 9.24 4.23 10.26 5.4 10.5M18.6 5.6C19.77 5.84 20.6 6.86 20.6 8.05C20.6 9.24 19.77 10.26 18.6 10.5M4.6 14.2C3.5 14.95 2.75 16.1 2.5 17.4M19.4 14.2C20.5 14.95 21.25 16.1 21.5 17.4",
      },
      {
        d: "M8.6 7.6a3.4 3.4 0 1 0 6.8 0 3.4 3.4 0 1 0-6.8 0z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1px))",
      },
    ],
  },
  role: {
    name: "role",
    paths: [
      {
        d: "M2.75 19.4a6 5.4 0 0 1 12 0 0.85 0.85 0 0 1-0.85 0.85H3.6a0.85 0.85 0 0 1-0.85-0.85zM5.25 7.4a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M17.75 6.1a1 1 0 0 1 0.7 0l2.4 0.85a0.8 0.8 0 0 1 0.55 0.75v2.6c0 2-1.35 3.4-3 4.1a0.8 0.8 0 0 1-0.6 0c-1.65-0.7-3-2.1-3-4.1V7.7a0.8 0.8 0 0 1 0.55-0.75z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:18.1px 10.2px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  reaction: {
    name: "reaction",
    paths: [
      { d: "M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0z", fill: "var(--culmen-icon-body,none)" },
      { d: "M9 9.4L9 10M15 9.4L15 10" },
      {
        d: "M8 14a4.7 4.7 0 0 0 8 0",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  like: {
    name: "like",
    paths: [
      {
        d: "M8.25 10.4l3-6.4a1.55 1.55 0 0 1 2.95 0.65V8.9h4.25a2.5 2.5 0 0 1 2.45 3l-1.2 6a2.9 2.9 0 0 1-2.85 2.35h-7.6a1 1 0 0 1-1-1z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M4 11v9",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  dislike: {
    name: "dislike",
    paths: [
      {
        d: "M8.25 13.6l3 6.4a1.55 1.55 0 0 0 2.95-0.65V15.1h4.25a2.5 2.5 0 0 0 2.45-3l-1.2-6a2.9 2.9 0 0 0-2.85-2.35h-7.6a1 1 0 0 0-1 1z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M4 13V4",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  call: {
    name: "call",
    paths: [
      {
        d: "M5.3 3.25h2.5a1.65 1.65 0 0 1 1.55 1.15l0.9 2.8a1.65 1.65 0 0 1-0.5 1.75L8.3 10.2a12 12 0 0 0 5.5 5.5l1.25-1.45a1.65 1.65 0 0 1 1.75-0.5l2.8 0.9a1.65 1.65 0 0 1 1.15 1.55v2.5a2 2 0 0 1-2.15 2.05A17 17 0 0 1 3.25 5.4 2 2 0 0 1 5.3 3.25z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M14.5 3.5a6.3 6.3 0 0 1 6 6",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  announcement: {
    name: "announcement",
    paths: [
      {
        d: "M2.75 9.93A1.9 1.9 0 0 1 4 8.15L13.95 4.53A1.9 1.9 0 0 1 16.5 6.31L16.5 16.19A1.9 1.9 0 0 1 13.95 17.97L4 14.35A1.9 1.9 0 0 1 2.75 12.57z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M6.6 15.2L7.3 18.8C7.52 19.78 8.43 20.44 9.43 20.36C10.43 20.27 11.21 19.45 11.25 18.45L11.25 17.05",
      },
      {
        d: "M20.4 9v4.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  translate: {
    name: "translate",
    paths: [
      {
        d: "M3 5.6L13.25 5.6M8.1 3.25L8.1 5.6M11.4 5.6C10.7 9.5 7.8 12.7 3.5 14.25M5.2 8.9C6.2 11.1 7.5 12.6 9.6 13.7",
      },
      {
        d: "M12.25 20.5l4.4-9.75 4.4 9.75M13.7 17.5h5.9",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  language: {
    name: "language",
    paths: [
      {
        d: "M7 3.5h10a4.25 4.25 0 0 1 4.25 4.25v5.5A4.25 4.25 0 0 1 17 17.5h-4.3l-4.1 3.2a0.9 0.9 0 0 1-1.45-0.7v-2.5H7a4.25 4.25 0 0 1-4.25-4.25v-5.5A4.25 4.25 0 0 1 7 3.5z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M9 13.4l3-6.65 3 6.65M10.1 11.25h3.8",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  "emoji-add": {
    name: "emoji-add",
    paths: [
      {
        d: "M2.75 13.25a8 8 0 1 0 16 0 8 8 0 1 0-16 0z",
        fill: "var(--culmen-icon-body,none)",
        stroke: "none",
      },
      {
        d: "M12.88 5.54C12.2 5.35 11.49 5.25 10.75 5.25C6.33 5.25 2.75 8.83 2.75 13.25C2.75 17.67 6.33 21.25 10.75 21.25C15.17 21.25 18.75 17.67 18.75 13.25C18.75 12.61 18.67 11.98 18.53 11.38",
      },
      {
        d: "M8.25 11.4L8.25 11.8M13.25 11.4L13.25 11.8M7.6 15.6C8.36 16.57 9.52 17.13 10.75 17.13C11.98 17.13 13.14 16.57 13.9 15.6",
      },
      {
        d: "M18.75 2.75v5.5M16 5.5h5.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:18.75px 5.5px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  mute: {
    name: "mute",
    paths: [
      {
        d: "M7 3.5h10a4.25 4.25 0 0 1 4.25 4.25v5.5A4.25 4.25 0 0 1 17 17.5h-4.3l-4.1 3.2a0.9 0.9 0 0 1-1.45-0.7v-2.5H7a4.25 4.25 0 0 1-4.25-4.25v-5.5A4.25 4.25 0 0 1 7 3.5z",
        fill: "var(--culmen-icon-body,none)",
        stroke: "none",
      },
      {
        d: "M7.83 3.5L17 3.5C19.35 3.5 21.25 5.4 21.25 7.75L21.25 13.25C21.25 14.28 20.89 15.22 20.28 15.95M13.33 17.5L12.7 17.5L8.6 20.7C8.33 20.91 7.97 20.95 7.66 20.8C7.35 20.65 7.15 20.34 7.15 20L7.15 17.5L7 17.5C4.65 17.5 2.75 15.6 2.75 13.25L2.75 7.75C2.75 7.51 2.77 7.27 2.81 7.03",
      },
      {
        d: "M3.5 3.5l17 17",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  thread: {
    name: "thread",
    paths: [
      {
        d: "M6.25 3.25h11.5a3 3 0 0 1 3 3v0.75a3 3 0 0 1-3 3h-11.5a3 3 0 0 1-3-3v-0.75a3 3 0 0 1 3-3z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M6.25 10L6.25 13.75C6.25 15.68 7.82 17.25 9.75 17.25L10 17.25" },
      {
        d: "M15.85 13.9h2.3a2.6 2.6 0 0 1 2.6 2.6v1.55a2.6 2.6 0 0 1-2.6 2.6h-2.3a2.6 2.6 0 0 1-2.6-2.6v-1.55a2.6 2.6 0 0 1 2.6-2.6z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  table: {
    name: "table",
    paths: [
      {
        d: "M6.5 3.75h11a3.75 3.75 0 0 1 3.75 3.75v9a3.75 3.75 0 0 1-3.75 3.75h-11a3.75 3.75 0 0 1-3.75-3.75v-9a3.75 3.75 0 0 1 3.75-3.75z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M2.75 9L21.25 9M8.75 9L8.75 20.25" },
      {
        d: "M13.5 12.1h3a1.5 1.5 0 0 1 1.5 1.5v1.9a1.5 1.5 0 0 1-1.5 1.5h-3a1.5 1.5 0 0 1-1.5-1.5v-1.9a1.5 1.5 0 0 1 1.5-1.5z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:15px 14.6px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  "row-add": {
    name: "row-add",
    paths: [
      {
        d: "M5.75 3.5h12.5a3 3 0 0 1 3 3v2.25a3 3 0 0 1-3 3h-12.5a3 3 0 0 1-3-3v-2.25a3 3 0 0 1 3-3z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M12 3.5L12 11.75" },
      {
        d: "M12 15v6M9 18h6",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 18px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  "column-add": {
    name: "column-add",
    paths: [
      {
        d: "M6.5 2.75h2.25a3 3 0 0 1 3 3v12.5a3 3 0 0 1-3 3h-2.25a3 3 0 0 1-3-3v-12.5a3 3 0 0 1 3-3z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M3.5 12L11.75 12" },
      {
        d: "M18 9v6M15 12h6",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:18px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  pivot: {
    name: "pivot",
    paths: [
      {
        d: "M4.55 2.75h1.9a1.8 1.8 0 0 1 1.8 1.8v1.9a1.8 1.8 0 0 1-1.8 1.8h-1.9a1.8 1.8 0 0 1-1.8-1.8v-1.9a1.8 1.8 0 0 1 1.8-1.8z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M12.25 5.5L20.5 5.5M5.5 12.25L5.5 20.5" },
      {
        d: "M12 18.75h3.75a3 3 0 0 0 3-3V12M15.9 14.6l2.85-2.85 2.85 2.85",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  formula: {
    name: "formula",
    paths: [
      {
        d: "M16.5 4.5C13.6 3.2 11.6 4.3 11.1 7.4L9.3 17C8.8 19.9 7.1 20.9 4.5 19.9M6.5 10L14.5 10",
      },
      {
        d: "M15 13.75l5.25 6M20.25 13.75l-5.25 6",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:17.6px 16.75px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  group: {
    name: "group",
    paths: [
      {
        d: "M8 6.5h1.6a1.5 1.5 0 0 1 1.5 1.5v1.6a1.5 1.5 0 0 1-1.5 1.5h-1.6a1.5 1.5 0 0 1-1.5-1.5v-1.6a1.5 1.5 0 0 1 1.5-1.5z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M3.25 7L3.25 5.75C3.25 4.37 4.37 3.25 5.75 3.25L7 3.25M17 3.25L18.25 3.25C19.63 3.25 20.75 4.37 20.75 5.75L20.75 7M20.75 17L20.75 18.25C20.75 19.63 19.63 20.75 18.25 20.75L17 20.75M7 20.75L5.75 20.75C4.37 20.75 3.25 19.63 3.25 18.25L3.25 17",
      },
      {
        d: "M14.4 12.9h1.6a1.5 1.5 0 0 1 1.5 1.5v1.6a1.5 1.5 0 0 1-1.5 1.5h-1.6a1.5 1.5 0 0 1-1.5-1.5v-1.6a1.5 1.5 0 0 1 1.5-1.5z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:15.25px 15.25px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  chart: {
    name: "chart",
    paths: [
      {
        d: "M4.5 12.25h0.5a1.5 1.5 0 0 1 1.5 1.5v5.5a1.5 1.5 0 0 1-1.5 1.5h-0.5a1.5 1.5 0 0 1-1.5-1.5v-5.5a1.5 1.5 0 0 1 1.5-1.5zM11 8h0.5a1.5 1.5 0 0 1 1.5 1.5v9.75a1.5 1.5 0 0 1-1.5 1.5h-0.5a1.5 1.5 0 0 1-1.5-1.5v-9.75a1.5 1.5 0 0 1 1.5-1.5z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M17.9 3.25h0.8a1.9 1.9 0 0 1 1.9 1.9v13.7a1.9 1.9 0 0 1-1.9 1.9h-0.8a1.9 1.9 0 0 1-1.9-1.9v-13.7a1.9 1.9 0 0 1 1.9-1.9z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:18.6px 20.75px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0),calc(1 + var(--culmen-icon-play,0)*-0.4))",
      },
    ],
  },
  "chart-line": {
    name: "chart-line",
    paths: [
      { d: "M3.5 3.5L3.5 16.75C3.5 18.82 5.18 20.5 7.25 20.5L20.5 20.5" },
      {
        d: "M7.5 14.5l3.6-4.2 3.2 2.6 5.4-6.8",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  "chart-area": {
    name: "chart-area",
    paths: [
      { d: "M3.5 3.5L3.5 16.75C3.5 18.82 5.18 20.5 7.25 20.5L20.5 20.5" },
      {
        d: "M7.6 12.95a1.4 1.4 0 0 1 0.45-1l2.6-2.6a1.4 1.4 0 0 1 1.9-0.05l1.5 1.3a1.4 1.4 0 0 0 1.9-0.05l2-2a1.3 1.3 0 0 1 2.2 0.95v5.45a1.5 1.5 0 0 1-1.5 1.5h-9.55a1.5 1.5 0 0 1-1.5-1.5z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  "chart-pie": {
    name: "chart-pie",
    paths: [
      {
        d: "M10 5.2a1.3 1.3 0 0 0-1.6-1.25 8.75 8.75 0 1 0 11.65 11.65A1.3 1.3 0 0 0 18.8 14h-6.3a2.5 2.5 0 0 1-2.5-2.5z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M13.5 4.1a1.25 1.25 0 0 1 1.6-1.2 8.7 8.7 0 0 1 6 6 1.25 1.25 0 0 1-1.2 1.6h-4.4a2 2 0 0 1-2-2z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*1.5px),calc(var(--culmen-icon-play,0)*-1.5px))",
      },
    ],
  },
  "chart-scatter": {
    name: "chart-scatter",
    paths: [
      { d: "M3.5 3.5L3.5 16.75C3.5 18.82 5.18 20.5 7.25 20.5L20.5 20.5" },
      {
        d: "M6.8 14a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
      {
        d: "M11 8.6a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
      {
        d: "M16 12.8a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
      {
        d: "M17 5.4a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  funnel: {
    name: "funnel",
    paths: [
      {
        d: "M3.77 6.12A1.6 1.6 0 0 1 5 3.5L19 3.5A1.6 1.6 0 0 1 20.23 6.12L15.12 12.31A1.6 1.6 0 0 0 14.75 13.33L14.75 18.6A1.6 1.6 0 0 1 13.15 20.2L10.85 20.2A1.6 1.6 0 0 1 9.25 18.6L9.25 13.33A1.6 1.6 0 0 0 8.88 12.31z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M9.6 7h4.8",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
      },
    ],
  },
  heatmap: {
    name: "heatmap",
    paths: [
      { d: "M5.4 5.4L5.41 5.4M5.4 18.6L5.41 18.6M12 18.6L12.01 18.6" },
      {
        d: "M17.27 3.1h2.25a1.38 1.38 0 0 1 1.38 1.38v2.25a1.38 1.38 0 0 1 -1.38 1.38h-2.25a1.38 1.38 0 0 1 -1.38 -1.38v-2.25a1.38 1.38 0 0 1 1.38 -1.38z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:15.3px 8.7px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
      {
        d: "M10.96 9.7h2.07a1.26 1.26 0 0 1 1.26 1.26v2.07a1.26 1.26 0 0 1 -1.26 1.26h-2.07a1.26 1.26 0 0 1 -1.26 -1.26v-2.07a1.26 1.26 0 0 1 1.26 -1.26z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:15.3px 8.7px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
      {
        d: "M17.36 9.7h2.07a1.26 1.26 0 0 1 1.26 1.26v2.07a1.26 1.26 0 0 1 -1.26 1.26h-2.07a1.26 1.26 0 0 1 -1.26 -1.26v-2.07a1.26 1.26 0 0 1 1.26 -1.26z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:15.3px 8.7px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
      {
        d: "M11.24 3.9h1.53a0.94 0.94 0 0 1 0.94 0.94v1.53a0.94 0.94 0 0 1 -0.94 0.94h-1.53a0.94 0.94 0 0 1 -0.94 -0.94v-1.53a0.94 0.94 0 0 1 0.94 -0.94z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:15.3px 8.7px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
      {
        d: "M4.73 10.5h1.35a0.83 0.83 0 0 1 0.83 0.83v1.35a0.83 0.83 0 0 1 -0.83 0.83h-1.35a0.83 0.83 0 0 1 -0.83 -0.83v-1.35a0.83 0.83 0 0 1 0.83 -0.83z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:15.3px 8.7px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
      {
        d: "M17.72 16.9h1.35a0.83 0.83 0 0 1 0.83 0.83v1.35a0.83 0.83 0 0 1 -0.83 0.83h-1.35a0.83 0.83 0 0 1 -0.83 -0.83v-1.35a0.83 0.83 0 0 1 0.83 -0.83z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:15.3px 8.7px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  "trending-up": {
    name: "trending-up",
    paths: [
      { d: "M3 17.25L8.6 11.35L12.5 14.95" },
      {
        d: "M14.6 12.4l6.2-6.4M15.25 5.75H21v5.75",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*1.5px),calc(var(--culmen-icon-play,0)*-1.5px))",
      },
    ],
  },
  "trending-down": {
    name: "trending-down",
    paths: [
      { d: "M3 6.75L8.6 12.65L12.5 9.05" },
      {
        d: "M14.6 11.6l6.2 6.4M15.25 18.25H21V12.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
      },
    ],
  },
  dashboard: {
    name: "dashboard",
    paths: [
      {
        d: "M5.45 3.25h2.6a2.2 2.2 0 0 1 2.2 2.2v5.6a2.2 2.2 0 0 1-2.2 2.2h-2.6a2.2 2.2 0 0 1-2.2-2.2v-5.6a2.2 2.2 0 0 1 2.2-2.2zM5.05 16.75h3.4a1.8 1.8 0 0 1 1.8 1.8v0.4a1.8 1.8 0 0 1-1.8 1.8h-3.4a1.8 1.8 0 0 1-1.8-1.8v-0.4a1.8 1.8 0 0 1 1.8-1.8zM15.95 10.75h2.6a2.2 2.2 0 0 1 2.2 2.2v5.6a2.2 2.2 0 0 1-2.2 2.2h-2.6a2.2 2.2 0 0 1-2.2-2.2v-5.6a2.2 2.2 0 0 1 2.2-2.2z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M15.55 3.25h3.4a1.8 1.8 0 0 1 1.8 1.8v0.4a1.8 1.8 0 0 1-1.8 1.8h-3.4a1.8 1.8 0 0 1-1.8-1.8v-0.4a1.8 1.8 0 0 1 1.8-1.8z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:17.25px 5.25px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  metric: {
    name: "metric",
    paths: [
      {
        d: "M4.6 18.6C1.74 14.78 2.25 9.42 5.78 6.21C9.3 3 14.7 3 18.22 6.21C21.75 9.42 22.26 14.78 19.4 18.6",
      },
      {
        d: "M10.3 13.4a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 13.4px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
      {
        d: "M12 13.5l3.9-3.9",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 13.4px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  target: {
    name: "target",
    paths: [
      {
        d: "M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M12 6.6C9.02 6.6 6.6 9.02 6.6 12C6.6 14.98 9.02 17.4 12 17.4C14.98 17.4 17.4 14.98 17.4 12",
      },
      {
        d: "M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  database: {
    name: "database",
    paths: [
      {
        d: "M12 2.9c4.6 0 8 1.4 8 3.3v11.6c0 1.9-3.4 3.3-8 3.3s-8-1.4-8-3.3V6.2c0-1.9 3.4-3.3 8-3.3z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M4 6.4C4 8.3 7.4 9.7 12 9.7C16.6 9.7 20 8.3 20 6.4" },
      {
        d: "M8.25 15.4c1.1 0.25 2.35 0.35 3.75 0.35s2.65-0.1 3.75-0.35",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  percent: {
    name: "percent",
    paths: [
      { d: "M18.75 5.25L5.25 18.75" },
      {
        d: "M4.15 6.75a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
      {
        d: "M14.65 17.25a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  calculator: {
    name: "calculator",
    paths: [
      {
        d: "M8 2.75h8a4 4 0 0 1 4 4v10.5a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4v-10.5a4 4 0 0 1 4-4z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M8.25 12.25L8.26 12.25M12 12.25L12.01 12.25M8.25 16.75L8.26 16.75M12 16.75L12.01 16.75M15.75 12.25L15.75 16.75",
      },
      {
        d: "M8.6 6h6.8a1.2 1.2 0 0 1 1.2 1.2v0.2a1.2 1.2 0 0 1-1.2 1.2h-6.8a1.2 1.2 0 0 1-1.2-1.2v-0.2a1.2 1.2 0 0 1 1.2-1.2z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 7.3px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  number: {
    name: "number",
    paths: [
      {
        d: "M6.75 4.5h10.5a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-7a4 4 0 0 1 4-4z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M7 9.9L8.9 8.6v6.8M12.4 10.2a1.9 1.9 0 1 1 3.3 1.3l-3.4 3.9h4.1",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  "text-field": {
    name: "text-field",
    paths: [
      {
        d: "M12.5 7L6 7C4.21 7 2.75 8.46 2.75 10.25L2.75 13.75C2.75 15.54 4.21 17 6 17L12.5 17M20 7.2C20.8 7.82 21.26 8.79 21.25 9.8L21.25 14.2C21.26 15.21 20.8 16.18 20 16.8M7 12L10.5 12",
      },
      {
        d: "M16.25 4.5v15M14 3.75c1.2 0 2.25 0.3 2.25 1.5 0-1.2 1.05-1.5 2.25-1.5M14 20.25c1.2 0 2.25-0.3 2.25-1.5 0 1.2 1.05 1.5 2.25 1.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:16.25px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0),calc(1 + var(--culmen-icon-play,0)*-0.85))",
      },
    ],
  },
  "date-field": {
    name: "date-field",
    paths: [
      {
        d: "M12.75 5L6 5C4.21 5 2.75 6.46 2.75 8.25L2.75 16.75C2.75 18.54 4.21 20 6 20L12.75 20M6.75 3L6.75 6.25M11.75 3L11.75 6.25M6.5 10.5L12 10.5",
      },
      {
        d: "M17.75 7v11M15.5 6.25c1.2 0 2.25 0.3 2.25 1.5 0-1.2 1.05-1.5 2.25-1.5M15.5 18.75c1.2 0 2.25-0.3 2.25-1.5 0 1.2 1.05 1.5 2.25 1.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:17.75px 12.5px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0),calc(1 + var(--culmen-icon-play,0)*-0.85))",
      },
    ],
  },
  json: {
    name: "json",
    paths: [
      {
        d: "M8.5 3.75L8 3.75C6.48 3.75 5.25 4.98 5.25 6.5L5.25 9.25C5.27 10.59 4.32 11.76 3 12C4.32 12.24 5.27 13.41 5.25 14.75L5.25 17.5C5.25 19.02 6.48 20.25 8 20.25L8.5 20.25M15.5 3.75L16 3.75C17.52 3.75 18.75 4.98 18.75 6.5L18.75 9.25C18.73 10.59 19.68 11.76 21 12C19.68 12.24 18.73 13.41 18.75 14.75L18.75 17.5C18.75 19.02 17.52 20.25 16 20.25L15.5 20.25",
      },
      {
        d: "M8 12a1.4 1.4 0 1 0 2.8 0 1.4 1.4 0 1 0-2.8 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
      {
        d: "M13.2 12a1.4 1.4 0 1 0 2.8 0 1.4 1.4 0 1 0-2.8 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  image: {
    name: "image",
    paths: [
      {
        d: "M6.75 3.75h10.5a4 4 0 0 1 4 4v8.5a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-8.5a4 4 0 0 1 4-4z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M5.4 16.4L8.4 13.4C8.85 12.95 9.46 12.69 10.1 12.69C10.74 12.69 11.35 12.95 11.8 13.4L16 17.6",
      },
      {
        d: "M14 8.9a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 1 0-3.8 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  camera: {
    name: "camera",
    paths: [
      {
        d: "M6 7h1.1a2 2 0 0 0 1.7-0.95l0.75-1.2A2 2 0 0 1 11.25 3.9h1.5a2 2 0 0 1 1.7 0.95l0.75 1.2a2 2 0 0 0 1.7 0.95H18a3.25 3.25 0 0 1 3.25 3.25v6.5A3.25 3.25 0 0 1 18 20H6a3.25 3.25 0 0 1-3.25-3.25v-6.5A3.25 3.25 0 0 1 6 7z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M8.9 13.2a3.1 3.1 0 1 0 6.2 0 3.1 3.1 0 1 0-6.2 0z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 13.2px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  video: {
    name: "video",
    paths: [
      {
        d: "M6.75 4.5h10.5a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-7a4 4 0 0 1 4-4z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M10 9.4v5.2a0.85 0.85 0 0 0 1.3 0.72l4.1-2.6a0.85 0.85 0 0 0 0-1.44l-4.1-2.6a0.85 0.85 0 0 0-1.3 0.72z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12.4px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  "video-off": {
    name: "video-off",
    paths: [
      {
        d: "M6.75 4.5h10.5a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-7a4 4 0 0 1 4-4z",
        fill: "var(--culmen-icon-body,none)",
        stroke: "none",
      },
      {
        d: "M8.72 4.5L17.25 4.5C19.46 4.5 21.25 6.29 21.25 8.5L21.25 15.5C21.25 15.96 21.17 16.4 21.03 16.81M15.28 19.5L6.75 19.5C4.54 19.5 2.75 17.71 2.75 15.5L2.75 8.5C2.75 8.04 2.83 7.6 2.97 7.19",
      },
      {
        d: "M3.5 3.5l17 17",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  microphone: {
    name: "microphone",
    paths: [
      {
        d: "M12 2.75h0a3.5 3.5 0 0 1 3.5 3.5v4.5a3.5 3.5 0 0 1-3.5 3.5h0a3.5 3.5 0 0 1-3.5-3.5v-4.5a3.5 3.5 0 0 1 3.5-3.5z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M4.75 11a7.25 7.25 0 0 0 14.5 0M12 18.4v2.6",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
      },
    ],
  },
  "microphone-off": {
    name: "microphone-off",
    paths: [
      {
        d: "M12 2.75h0a3.5 3.5 0 0 1 3.5 3.5v4.5a3.5 3.5 0 0 1-3.5 3.5h0a3.5 3.5 0 0 1-3.5-3.5v-4.5a3.5 3.5 0 0 1 3.5-3.5z",
        fill: "var(--culmen-icon-body,none)",
        stroke: "none",
      },
      {
        d: "M8.87 4.68C9.45 3.54 10.63 2.75 12 2.75C13.93 2.75 15.5 4.32 15.5 6.25L15.5 10.75C15.5 10.91 15.49 11.07 15.47 11.22",
      },
      {
        d: "M4.75 11C4.75 15 8 18.25 12 18.25C12.58 18.25 13.15 18.18 13.7 18.05M18.48 14.25C18.97 13.27 19.25 12.17 19.25 11M12 18.4L12 21",
      },
      {
        d: "M3.5 3.5l17 17",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  volume: {
    name: "volume",
    paths: [
      {
        d: "M3 10.5A1.75 1.75 0 0 1 4.75 8.75h2.1L11 5.2a0.95 0.95 0 0 1 1.55 0.75v12.1a0.95 0.95 0 0 1-1.55 0.75l-4.15-3.55h-2.1A1.75 1.75 0 0 1 3 13.5z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M16 9a4.6 4.6 0 0 1 0 6M19 6.25a8.4 8.4 0 0 1 0 11.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  "volume-off": {
    name: "volume-off",
    paths: [
      {
        d: "M3 10.5A1.75 1.75 0 0 1 4.75 8.75h2.1L11 5.2a0.95 0.95 0 0 1 1.55 0.75v12.1a0.95 0.95 0 0 1-1.55 0.75l-4.15-3.55h-2.1A1.75 1.75 0 0 1 3 13.5z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M16 9.5l5 5M21 9.5l-5 5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:18.5px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  headphones: {
    name: "headphones",
    paths: [
      { d: "M3.75 14.5V12a8.25 8.25 0 0 1 16.5 0v2.5" },
      {
        d: "M5.35 13.4h0.4a1.75 1.75 0 0 1 1.75 1.75v3.1a1.75 1.75 0 0 1-1.75 1.75h-0.4a1.75 1.75 0 0 1-1.75-1.75v-3.1a1.75 1.75 0 0 1 1.75-1.75z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 16px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
      {
        d: "M18.25 13.4h0.4a1.75 1.75 0 0 1 1.75 1.75v3.1a1.75 1.75 0 0 1-1.75 1.75h-0.4a1.75 1.75 0 0 1-1.75-1.75v-3.1a1.75 1.75 0 0 1 1.75-1.75z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 16px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  music: {
    name: "music",
    paths: [
      { d: "M9.25 17.4V6.6a1.75 1.75 0 0 1 1.35-1.7l7.4-1.75a1 1 0 0 1 1.25 1V15" },
      {
        d: "M3.5 17.6a2.9 2.9 0 1 0 5.8 0 2.9 2.9 0 1 0-5.8 0z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
      {
        d: "M13.5 15.4a2.9 2.9 0 1 0 5.8 0 2.9 2.9 0 1 0-5.8 0z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  movie: {
    name: "movie",
    paths: [
      {
        d: "M6.75 3.75h10.5a4 4 0 0 1 4 4v8.5a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-8.5a4 4 0 0 1 4-4z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M7.5 3.75L7.5 20.25M2.75 9.25L7.5 9.25M2.75 14.75L7.5 14.75" },
      {
        d: "M12.25 9.25v5.5l4.5-2.75z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:14px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  play: {
    name: "play",
    paths: [
      {
        d: "M5.9 6.49A1.6 1.6 0 0 1 8.35 5.13L17.17 10.64A1.6 1.6 0 0 1 17.17 13.36L8.35 18.87A1.6 1.6 0 0 1 5.9 17.51z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:11px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  pause: {
    name: "pause",
    paths: [
      {
        d: "M7 4h1a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-12a2 2 0 0 1 2-2z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
      {
        d: "M16 4h1a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-12a2 2 0 0 1 2-2z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  stop: {
    name: "stop",
    paths: [
      {
        d: "M8 4.5h8a3.5 3.5 0 0 1 3.5 3.5v8a3.5 3.5 0 0 1-3.5 3.5h-8a3.5 3.5 0 0 1-3.5-3.5v-8a3.5 3.5 0 0 1 3.5-3.5z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  record: {
    name: "record",
    paths: [
      {
        d: "M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M7.4 12a4.6 4.6 0 1 0 9.2 0 4.6 4.6 0 1 0 -9.2 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  "skip-next": {
    name: "skip-next",
    paths: [
      { d: "M19.25 5.25L19.25 18.75" },
      {
        d: "M4.5 7.99A1.6 1.6 0 0 1 6.95 6.63L13.37 10.64A1.6 1.6 0 0 1 13.37 13.36L6.95 17.37A1.6 1.6 0 0 1 4.5 16.01z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  "skip-previous": {
    name: "skip-previous",
    paths: [
      { d: "M4.75 5.25L4.75 18.75" },
      {
        d: "M17.05 6.64A1.6 1.6 0 0 1 19.5 7.99L19.5 16.01A1.6 1.6 0 0 1 17.05 17.36L10.66 13.36A1.6 1.6 0 0 1 10.66 10.64z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:14px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  "fast-forward": {
    name: "fast-forward",
    paths: [
      {
        d: "M2.9 8.19A1.5 1.5 0 0 1 5.23 6.94L11 10.75A1.5 1.5 0 0 1 11 13.25L5.23 17.06A1.5 1.5 0 0 1 2.9 15.81z",
        fill: "var(--culmen-icon-body,none)",
        stroke: "none",
      },
      {
        d: "M9.44 14.28L5.23 17.06C4.77 17.37 4.18 17.39 3.69 17.13C3.2 16.87 2.9 16.36 2.9 15.81L2.9 8.19C2.9 7.64 3.2 7.13 3.69 6.87C4.18 6.61 4.77 6.63 5.23 6.94L9.44 9.72",
      },
      {
        d: "M12.4 8.19A1.5 1.5 0 0 1 14.73 6.94L20.5 10.75A1.5 1.5 0 0 1 20.5 13.25L14.73 17.06A1.5 1.5 0 0 1 12.4 15.81z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  rewind: {
    name: "rewind",
    paths: [
      {
        d: "M21.1 15.81A1.5 1.5 0 0 1 18.77 17.06L13 13.25A1.5 1.5 0 0 1 13 10.75L18.77 6.94A1.5 1.5 0 0 1 21.1 8.19z",
        fill: "var(--culmen-icon-body,none)",
        stroke: "none",
      },
      {
        d: "M14.56 9.72L18.77 6.94C19.23 6.63 19.82 6.61 20.31 6.87C20.8 7.13 21.1 7.64 21.1 8.19L21.1 15.81C21.1 16.36 20.8 16.87 20.31 17.13C19.82 17.39 19.23 17.37 18.77 17.06L14.56 14.28",
      },
      {
        d: "M11.6 15.81A1.5 1.5 0 0 1 9.27 17.06L3.5 13.25A1.5 1.5 0 0 1 3.5 10.75L9.27 6.94A1.5 1.5 0 0 1 11.6 8.19z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:7px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  repeat: {
    name: "repeat",
    paths: [
      { d: "M20.5 12.5L20.5 13.5C20.5 15.71 18.71 17.5 16.5 17.5L4 17.5M7.5 14L4 17.5L7.5 21" },
      {
        d: "M3.5 11.5v-1a4 4 0 0 1 4-4H20M16.5 3l3.5 3.5L16.5 10",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  shuffle: {
    name: "shuffle",
    paths: [
      {
        d: "M3 6.75L5.4 6.75C7.04 6.75 8.57 7.56 9.5 8.9L9.87 9.42M13.53 14.58L13.9 15.1C14.83 16.44 16.36 17.25 18 17.25L20.75 17.25M17.75 14.25L20.75 17.25L17.75 20.25",
      },
      {
        d: "M3 17.25h2.4a5 5 0 0 0 4.1-2.15l4.4-6.2A5 5 0 0 1 18 6.75h2.75M17.75 3.75l3 3-3 3",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  caption: {
    name: "caption",
    paths: [
      {
        d: "M6.75 3.75h10.5a4 4 0 0 1 4 4v8.5a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-8.5a4 4 0 0 1 4-4z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M6.5 12h4.25M14 12h3.5M6.5 15.75h2.25M12 15.75h5.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  "screen-share": {
    name: "screen-share",
    paths: [
      {
        d: "M6.5 3.5h11a3.75 3.75 0 0 1 3.75 3.75v5.75a3.75 3.75 0 0 1-3.75 3.75h-11a3.75 3.75 0 0 1-3.75-3.75v-5.75a3.75 3.75 0 0 1 3.75-3.75z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M8 20.5L16 20.5" },
      {
        d: "M12 13.1V7.2M9.4 9.6L12 7l2.6 2.6",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  desktop: {
    name: "desktop",
    paths: [
      {
        d: "M6.5 3.5h11a3.75 3.75 0 0 1 3.75 3.75v5.75a3.75 3.75 0 0 1-3.75 3.75h-11a3.75 3.75 0 0 1-3.75-3.75v-5.75a3.75 3.75 0 0 1 3.75-3.75z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M8 20.5h8",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  mobile: {
    name: "mobile",
    paths: [
      {
        d: "M9.5 2.75h5a3.5 3.5 0 0 1 3.5 3.5v11.5a3.5 3.5 0 0 1-3.5 3.5h-5a3.5 3.5 0 0 1-3.5-3.5v-11.5a3.5 3.5 0 0 1 3.5-3.5z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M10.75 17.25h2.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  tablet: {
    name: "tablet",
    paths: [
      {
        d: "M7.5 2.75h9a3.75 3.75 0 0 1 3.75 3.75v11a3.75 3.75 0 0 1-3.75 3.75h-9a3.75 3.75 0 0 1-3.75-3.75v-11a3.75 3.75 0 0 1 3.75-3.75z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M10 17.25h4",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  keyboard: {
    name: "keyboard",
    paths: [
      {
        d: "M6.5 5.5h11a3.75 3.75 0 0 1 3.75 3.75v5.5a3.75 3.75 0 0 1-3.75 3.75h-11a3.75 3.75 0 0 1-3.75-3.75v-5.5a3.75 3.75 0 0 1 3.75-3.75z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M6.75 9.75L6.76 9.75M10.25 9.75L10.26 9.75M13.75 9.75L13.76 9.75M17.25 9.75L17.26 9.75",
      },
      {
        d: "M8 14.4h8",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  wifi: {
    name: "wifi",
    paths: [
      { d: "M2.75 9.75C7.89 4.71 16.11 4.71 21.25 9.75M6.1 13.4C9.37 10.17 14.63 10.17 17.9 13.4" },
      {
        d: "M10.25 18.25a1.75 1.75 0 1 0 3.5 0 1.75 1.75 0 1 0-3.5 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 18.25px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  "wifi-off": {
    name: "wifi-off",
    paths: [
      {
        d: "M2.75 9.75C3.18 9.33 3.63 8.94 4.09 8.59M10.33 6.07C14.21 5.58 18.25 6.81 21.25 9.75M6.1 13.4C6.65 12.86 7.25 12.41 7.88 12.06M16.59 12.34C17.05 12.64 17.49 13 17.9 13.4M11.5 18.4C11.5 18.68 11.72 18.9 12 18.9C12.28 18.9 12.5 18.68 12.5 18.4C12.5 18.12 12.28 17.9 12 17.9C11.72 17.9 11.5 18.12 11.5 18.4z",
      },
      {
        d: "M3.5 3.5l17 17",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  power: {
    name: "power",
    paths: [
      {
        d: "M7.2 5.7C4.19 7.8 2.89 11.61 3.99 15.11C5.08 18.61 8.33 20.99 12 20.99C15.67 20.99 18.92 18.61 20.01 15.11C21.11 11.61 19.81 7.8 16.8 5.7",
      },
      {
        d: "M12 2.75v8.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
      },
    ],
  },
  battery: {
    name: "battery",
    paths: [
      {
        d: "M6.25 6.5h8.75a3.5 3.5 0 0 1 3.5 3.5v4a3.5 3.5 0 0 1-3.5 3.5h-8.75a3.5 3.5 0 0 1-3.5-3.5v-4a3.5 3.5 0 0 1 3.5-3.5z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M21.4 10.75L21.4 13.25" },
      {
        d: "M7.05 9.5h3.4a1.3 1.3 0 0 1 1.3 1.3v2.4a1.3 1.3 0 0 1-1.3 1.3h-3.4a1.3 1.3 0 0 1-1.3-1.3v-2.4a1.3 1.3 0 0 1 1.3-1.3z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  lock: {
    name: "lock",
    paths: [
      {
        d: "M7.25 10.25h9.5a3.5 3.5 0 0 1 3.5 3.5v3.75a3.5 3.5 0 0 1-3.5 3.5h-9.5a3.5 3.5 0 0 1-3.5-3.5v-3.75a3.5 3.5 0 0 1 3.5-3.5z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M7.75 10.25L7.75 7.2C7.75 4.85 9.65 2.95 12 2.95C14.35 2.95 16.25 4.85 16.25 7.2L16.25 10.25",
      },
      {
        d: "M10.3 15.6a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 15.6px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  unlock: {
    name: "unlock",
    paths: [
      {
        d: "M7.25 10.25h9.5a3.5 3.5 0 0 1 3.5 3.5v3.75a3.5 3.5 0 0 1-3.5 3.5h-9.5a3.5 3.5 0 0 1-3.5-3.5v-3.75a3.5 3.5 0 0 1 3.5-3.5z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M7.75 10.25L7.75 7.2C7.73 5.15 9.18 3.39 11.19 3C13.19 2.61 15.2 3.7 15.95 5.6" },
      {
        d: "M10.3 15.6a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 15.6px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  protection: {
    name: "protection",
    paths: [
      {
        d: "M12 2.9c0.35 0 0.7 0.08 1 0.25l5.6 2.5A2.4 2.4 0 0 1 20 7.85c0.1 6-2.2 10.65-7 13a2.2 2.2 0 0 1-2 0C6.2 18.5 3.9 13.85 4 7.85a2.4 2.4 0 0 1 1.4-2.2l5.6-2.5c0.3-0.17 0.65-0.25 1-0.25z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M12.5 7.2a0.9 0.9 0 0 1 1.25-0.8l1.9 0.85a0.9 0.9 0 0 1 0.5 0.75c0.1 3.4-0.9 6.1-2.6 7.7a0.65 0.65 0 0 1-1.05-0.5z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  key: {
    name: "key",
    style: "transform-origin:8px 16px;transform:rotate(calc(var(--culmen-icon-play,0)*-14deg))",
    paths: [
      { d: "M11.2 12.8l8.8-8.8M16.6 7.4l3.1 3.1" },
      {
        d: "M3.5 16.1a4.4 4.4 0 1 0 8.8 0 4.4 4.4 0 1 0 -8.8 0z",
        stroke: "var(--culmen-icon-peak,currentColor)",
      },
    ],
  },
  fingerprint: {
    name: "fingerprint",
    paths: [
      {
        d: "M4.6 7.6C6.28 5.17 9.05 3.72 12 3.72C14.95 3.72 17.72 5.17 19.4 7.6M3.6 14.8C3.8 13.81 3.87 12.8 3.8 11.8M20.3 11.6C20.45 13.6 20.3 15.5 19.9 17.2M7.6 19.6C8.1 18.2 8.35 16.6 8.35 14.7L8.35 12.5C8.35 10.48 9.98 8.85 12 8.85C14.02 8.85 15.65 10.48 15.65 12.5L15.65 14.2C15.65 16.6 15.35 18.8 14.65 20.6",
      },
      {
        d: "M12 12.4v2.5c0 2.3-0.35 4.3-1.05 5.9",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  password: {
    name: "password",
    paths: [
      {
        d: "M6.5 6h11a3.75 3.75 0 0 1 3.75 3.75v4.5a3.75 3.75 0 0 1-3.75 3.75h-11a3.75 3.75 0 0 1-3.75-3.75v-4.5a3.75 3.75 0 0 1 3.75-3.75z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M5.9 12a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
      {
        d: "M10.5 12a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
      {
        d: "M15.1 12a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  server: {
    name: "server",
    paths: [
      {
        d: "M5.35 3.5h13.3a2.6 2.6 0 0 1 2.6 2.6v2.05a2.6 2.6 0 0 1-2.6 2.6h-13.3a2.6 2.6 0 0 1-2.6-2.6v-2.05a2.6 2.6 0 0 1 2.6-2.6zM5.35 13.25h13.3a2.6 2.6 0 0 1 2.6 2.6v2.05a2.6 2.6 0 0 1-2.6 2.6h-13.3a2.6 2.6 0 0 1-2.6-2.6v-2.05a2.6 2.6 0 0 1 2.6-2.6z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M12.5 7.1L17.25 7.1M12.5 16.9L17.25 16.9" },
      {
        d: "M5.75 7.1a1.25 1.25 0 1 0 2.5 0 1.25 1.25 0 1 0-2.5 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:7px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0),calc(1 + var(--culmen-icon-play,0)*-0.85))",
      },
      {
        d: "M5.75 16.9a1.25 1.25 0 1 0 2.5 0 1.25 1.25 0 1 0-2.5 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:7px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0),calc(1 + var(--culmen-icon-play,0)*-0.85))",
      },
    ],
  },
  cloud: {
    name: "cloud",
    style:
      "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    paths: [
      {
        d: "M6.9 19.25a4.3 4.3 0 0 1-0.6-8.55 5.9 5.9 0 0 1 11.4-0.4 4.5 4.5 0 0 1-0.6 8.95z",
        fill: "var(--culmen-icon-body,none)",
      },
    ],
  },
  "cloud-upload": {
    name: "cloud-upload",
    paths: [
      {
        d: "M6.8 17.9C4.51 17.93 2.63 16.09 2.6 13.8C2.57 11.51 4.41 9.63 6.7 9.6C7.37 7.18 9.53 5.48 12.04 5.41C14.55 5.35 16.8 6.92 17.6 9.3C19.72 9.65 21.27 11.49 21.24 13.64C21.22 15.79 19.63 17.6 17.5 17.9",
      },
      {
        d: "M12 20.75V12.3M8.9 15.2l3.1-3.1 3.1 3.1",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  code: {
    name: "code",
    paths: [
      { d: "M7.75 6.5L2.75 12L7.75 17.5M16.25 6.5L21.25 12L16.25 17.5" },
      {
        d: "M13.4 4.75l-2.8 14.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  terminal: {
    name: "terminal",
    paths: [
      {
        d: "M6.75 3.75h10.5a4 4 0 0 1 4 4v8.5a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-8.5a4 4 0 0 1 4-4z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M7 9l3 3-3 3M12.75 15.25h4",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  bug: {
    name: "bug",
    paths: [
      {
        d: "M12 7a5 5 0 0 1 5 5v3.25a5 5 0 0 1-10 0V12a5 5 0 0 1 5-5z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M8.75 7.6L8.75 6.25C8.75 4.46 10.21 3 12 3C13.79 3 15.25 4.46 15.25 6.25L15.25 7.6M3.25 13.25L7 13.25M17 13.25L20.75 13.25M4.25 6.75L7.55 9.65M19.75 6.75L16.45 9.65M4.25 20L7.65 17.6M19.75 20L16.35 17.6",
      },
      {
        d: "M12 12.2v4",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  "git-branch": {
    name: "git-branch",
    paths: [
      {
        d: "M3.85 5.25a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 1 0-4.8 0zM3.85 19a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 1 0-4.8 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M6.25 7.65L6.25 16.6M17.75 11.1C17.75 11.74 17.5 12.35 17.05 12.8C16.6 13.25 15.99 13.5 15.35 13.5L6.25 13.5",
      },
      {
        d: "M15.15 5.25a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:17.75px 5.25px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  "git-commit": {
    name: "git-commit",
    paths: [
      { d: "M2.75 12L5.06 12M18.94 12L21.25 12" },
      {
        d: "M8.1 12a3.9 3.9 0 1 0 7.8 0 3.9 3.9 0 1 0-7.8 0z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  "git-pull-request": {
    name: "git-pull-request",
    paths: [
      {
        d: "M3.85 5.25a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 1 0-4.8 0zM3.85 18.75a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 1 0-4.8 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M6.25 7.65L6.25 16.35M12.25 5.25L14.75 5.25C16.41 5.25 17.75 6.59 17.75 8.25L17.75 12.75M14.6 2.6L12 5.25L14.6 7.9",
      },
      {
        d: "M15.15 18.5a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:17.75px 18.5px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  package: {
    name: "package",
    paths: [
      {
        d: "M10.92 2.61A2.2 2.2 0 0 1 13.08 2.61L19.78 6.37A2.2 2.2 0 0 1 20.9 8.29L20.9 15.71A2.2 2.2 0 0 1 19.78 17.63L13.08 21.39A2.2 2.2 0 0 1 10.92 21.39L4.22 17.63A2.2 2.2 0 0 1 3.1 15.71L3.1 8.29A2.2 2.2 0 0 1 4.22 6.37z",
        fill: "var(--culmen-icon-body,none)",
        stroke: "none",
      },
      {
        d: "M10.08 3.08L10.92 2.61C11.59 2.23 12.41 2.23 13.08 2.61L19.78 6.37C20.47 6.76 20.9 7.49 20.9 8.29L20.9 15.71C20.9 16.51 20.47 17.24 19.78 17.63L13.08 21.39C12.41 21.77 11.59 21.77 10.92 21.39L4.22 17.63C3.53 17.24 3.1 16.51 3.1 15.71L3.1 8.29C3.1 7.49 3.53 6.76 4.22 6.37L4.64 6.14",
      },
      { d: "M3.7 7.5L12 12.2L13.04 11.61M18.74 8.38L20.3 7.5M12 12.2L12 21.2" },
      {
        d: "M7.5 5.1l8.6 4.8v3.2",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  api: {
    name: "api",
    paths: [
      {
        d: "M6.75 5.5h10.5a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-5a4 4 0 0 1 4-4z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M6.25 14.75L8 9.25l1.75 5.5M12.6 14.75v-5.5h1.25a1.7 1.7 0 0 1 0 3.4H12.6M17.6 9.25v5.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  processor: {
    name: "processor",
    paths: [
      {
        d: "M8.75 5.25h6.5a3.5 3.5 0 0 1 3.5 3.5v6.5a3.5 3.5 0 0 1-3.5 3.5h-6.5a3.5 3.5 0 0 1-3.5-3.5v-6.5a3.5 3.5 0 0 1 3.5-3.5z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M9 2.4L9 3.3M15 2.4L15 3.3M9 20.7L9 21.6M15 20.7L15 21.6M2.4 9L3.3 9M2.4 15L3.3 15M20.7 9L21.6 9M20.7 15L21.6 15",
      },
      {
        d: "M11.1 9.6h1.8a1.5 1.5 0 0 1 1.5 1.5v1.8a1.5 1.5 0 0 1-1.5 1.5h-1.8a1.5 1.5 0 0 1-1.5-1.5v-1.8a1.5 1.5 0 0 1 1.5-1.5z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  integration: {
    name: "integration",
    paths: [
      { d: "M7 9.25h10v2.5a5 5 0 0 1-10 0z", fill: "var(--culmen-icon-body,none)" },
      { d: "M9.25 3.5L9.25 9.25M14.75 3.5L14.75 9.25" },
      {
        d: "M12 19.9v1.4",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  "qr-code": {
    name: "qr-code",
    paths: [
      {
        d: "M5.25 3.25h2.75a2 2 0 0 1 2 2v2.75a2 2 0 0 1-2 2h-2.75a2 2 0 0 1-2-2v-2.75a2 2 0 0 1 2-2zM16 3.25h2.75a2 2 0 0 1 2 2v2.75a2 2 0 0 1-2 2h-2.75a2 2 0 0 1-2-2v-2.75a2 2 0 0 1 2-2zM5.25 14h2.75a2 2 0 0 1 2 2v2.75a2 2 0 0 1-2 2h-2.75a2 2 0 0 1-2-2v-2.75a2 2 0 0 1 2-2z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M14 14.25v2.5M17.4 20.75h3.35v-2.5M20.75 14.25v0.01M14 20.75v0.01",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  webhook: {
    name: "webhook",
    paths: [
      {
        d: "M3.25 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0zM14.75 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M9.25 17h5.5M7.8 14.4l2.6-4.5M16.2 14.4l-3-5.2" },
      {
        d: "M9 6.25a3 3 0 1 0 6 0 3 3 0 1 0-6 0z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 6.25px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  deploy: {
    name: "deploy",
    paths: [
      {
        d: "M11.38 10.11A1.4 1.4 0 0 1 12.62 10.11L19.36 13.45A1.4 1.4 0 0 1 19.36 15.95L12.62 19.29A1.4 1.4 0 0 1 11.38 19.29L4.64 15.95A1.4 1.4 0 0 1 4.64 13.45z",
        fill: "var(--culmen-icon-body,none)",
        stroke: "none",
      },
      {
        d: "M15.01 11.29L19.36 13.45C19.83 13.69 20.13 14.17 20.13 14.7C20.13 15.23 19.83 15.71 19.36 15.95L12.62 19.29C12.23 19.48 11.77 19.48 11.38 19.29L4.64 15.95C4.17 15.71 3.87 15.23 3.87 14.7C3.87 14.17 4.17 13.69 4.64 13.45L8.99 11.29",
      },
      {
        d: "M12 13.4V3.2M8.4 6.7L12 3.1l3.6 3.6",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  log: {
    name: "log",
    paths: [
      { d: "M8.5 5L20.5 5M8.5 12L20.5 12M8.5 19L15.5 19" },
      {
        d: "M3.75 3.75v2.5M3.75 10.75v2.5M3.75 17.75v2.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  audit: {
    name: "audit",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M9.3 12.4a2.9 2.9 0 1 0 5.8 0 2.9 2.9 0 1 0-5.8 0z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12.2px 12.4px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
      {
        d: "M14.6 14.9l1.4 1.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12.2px 12.4px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  test: {
    name: "test",
    paths: [
      {
        d: "M9.75 3.25h4.5v5.5l4.9 8.35a2.5 2.5 0 0 1-2.15 3.75H7a2.5 2.5 0 0 1-2.15-3.75l4.9-8.35z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M8.25 3.25L15.75 3.25" },
      {
        d: "M10 16.2h4",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  layers: {
    name: "layers",
    paths: [
      {
        d: "M4 13L11 16.45C11.63 16.76 12.37 16.76 13 16.45L20 13M4 17.25L11 20.7C11.63 21.01 12.37 21.01 13 20.7L20 17.25",
      },
      {
        d: "M11 3.5a2.3 2.3 0 0 1 2 0l6.6 3.2a1.2 1.2 0 0 1 0 2.2L13 12.1a2.3 2.3 0 0 1-2 0L4.4 8.9a1.2 1.2 0 0 1 0-2.2z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  calendar: {
    name: "calendar",
    paths: [
      {
        d: "M7 4.75h10a3.75 3.75 0 0 1 3.75 3.75v8.5a3.75 3.75 0 0 1-3.75 3.75h-10a3.75 3.75 0 0 1-3.75-3.75v-8.5a3.75 3.75 0 0 1 3.75-3.75z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M8 2.75L8 6.25M16 2.75L16 6.25" },
      { d: "M7 10.25L17 10.25" },
      {
        d: "M13.8 13.25h2a1.4 1.4 0 0 1 1.4 1.4v1.3a1.4 1.4 0 0 1-1.4 1.4h-2a1.4 1.4 0 0 1-1.4-1.4v-1.3a1.4 1.4 0 0 1 1.4-1.4z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:14.8px 15.25px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  "calendar-add": {
    name: "calendar-add",
    paths: [
      {
        d: "M7 4.75h10a3.75 3.75 0 0 1 3.75 3.75v8.5a3.75 3.75 0 0 1-3.75 3.75h-10a3.75 3.75 0 0 1-3.75-3.75v-8.5a3.75 3.75 0 0 1 3.75-3.75z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M8 2.75L8 6.25M16 2.75L16 6.25" },
      { d: "M7 10.15L17 10.15" },
      {
        d: "M12 13.15v4.6M9.7 15.45h4.6",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 15.6px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  clock: {
    name: "clock",
    paths: [
      {
        d: "M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M12 6.75V12l3.5 2.2",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  history: {
    name: "history",
    paths: [
      {
        d: "M4.4 7.6C6.73 3.79 11.52 2.29 15.61 4.1C19.69 5.91 21.8 10.47 20.53 14.76C19.27 19.04 15.02 21.73 10.61 21.03C6.19 20.33 2.98 16.47 3.1 12M3.75 3.25L3.75 7.9L8.4 7.9",
      },
      {
        d: "M12.2 7.5v4.75l3.1 2",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  alarm: {
    name: "alarm",
    paths: [
      {
        d: "M4.25 13a7.75 7.75 0 1 0 15.5 0 7.75 7.75 0 1 0-15.5 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M3 6.75L6.25 4M21 6.75L17.75 4" },
      {
        d: "M12 9.1V13l2.6 1.7",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  wait: {
    name: "wait",
    paths: [
      {
        d: "M6.5 3.25h11v3.1a4.5 4.5 0 0 1-1.6 3.45L13.3 12l2.6 2.2a4.5 4.5 0 0 1 1.6 3.45v3.1h-11v-3.1a4.5 4.5 0 0 1 1.6-3.45l2.6-2.2-2.6-2.2a4.5 4.5 0 0 1-1.6-3.45z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M10.6 17.4h2.8",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  timeline: {
    name: "timeline",
    paths: [
      {
        d: "M4.75 3h6a2 2 0 0 1 2 2v0a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2v0a2 2 0 0 1 2-2zM13.25 17h6a2 2 0 0 1 2 2v0a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2v0a2 2 0 0 1 2-2z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M8.5 10h7a2 2 0 0 1 2 2v0a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v0a2 2 0 0 1 2-2z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  milestone: {
    name: "milestone",
    paths: [
      { d: "M2.5 12L4.08 12M19.92 12L21.5 12" },
      {
        d: "M10.7 7.9a1.85 1.85 0 0 1 2.6 0l2.8 2.8a1.85 1.85 0 0 1 0 2.6l-2.8 2.8a1.85 1.85 0 0 1-2.6 0l-2.8-2.8a1.85 1.85 0 0 1 0-2.6z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  dependency: {
    name: "dependency",
    paths: [
      {
        d: "M4.95 3h4.6a2.2 2.2 0 0 1 2.2 2.2v1.6a2.2 2.2 0 0 1 -2.2 2.2h-4.6a2.2 2.2 0 0 1 -2.2 -2.2v-1.6a2.2 2.2 0 0 1 2.2 -2.2zM4.95 15h4.6a2.2 2.2 0 0 1 2.2 2.2v1.6a2.2 2.2 0 0 1 -2.2 2.2h-4.6a2.2 2.2 0 0 1 -2.2 -2.2v-1.6a2.2 2.2 0 0 1 2.2 -2.2z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M15.2 18h2.05a3.75 3.75 0 0 0 3.75-3.75v-4.5a3.75 3.75 0 0 0-3.75-3.75h-2.3M17.1 3.6l-2.4 2.4 2.4 2.4",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  task: {
    name: "task",
    paths: [
      {
        d: "M16 5.45C14.65 4.54 13.01 4 11.25 4C6.56 4 2.75 7.81 2.75 12.5C2.75 17.19 6.56 21 11.25 21C15.94 21 19.75 17.19 19.75 12.5C19.75 11.91 19.69 11.34 19.58 10.79",
      },
      {
        d: "M8 11.9l3.1 3.1L20.75 5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  subtask: {
    name: "subtask",
    paths: [
      {
        d: "M4.65 3h1.95a1.9 1.9 0 0 1 1.9 1.9v1.95a1.9 1.9 0 0 1 -1.9 1.9h-1.95a1.9 1.9 0 0 1 -1.9 -1.9v-1.95a1.9 1.9 0 0 1 1.9 -1.9z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M12 5.85L20.75 5.85M5.6 8.75L5.6 14.7C5.59 16.11 6.57 17.34 7.95 17.65" },
      {
        d: "M13.5 14.65h2a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2v-2a2 2 0 0 1 2 -2z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:14.5px 17.65px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  kanban: {
    name: "kanban",
    paths: [
      {
        d: "M5.1 3.5h0.6a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-0.6a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2zM18.3 3.5h0.6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-0.6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M11.8 3.5h0.4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-0.4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
      },
    ],
  },
  deadline: {
    name: "deadline",
    paths: [
      {
        d: "M10.8 20.15C6.7 19.59 3.64 16.07 3.67 11.93C3.69 7.79 6.78 4.3 10.89 3.79C15 3.28 18.86 5.89 19.9 9.9M11.75 7.5L11.75 12L13.65 13.25",
      },
      {
        d: "M17.05 18.25a1.35 1.35 0 1 0 2.7 0 1.35 1.35 0 1 0-2.7 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
      {
        d: "M18.4 12.9v1.9",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  priority: {
    name: "priority",
    paths: [
      { d: "M4 20L4 16M9.35 20L9.35 12.5" },
      {
        d: "M14.6 8.75h0.2a1.2 1.2 0 0 1 1.2 1.2v9.7a1.2 1.2 0 0 1-1.2 1.2h-0.2a1.2 1.2 0 0 1-1.2-1.2v-9.7a1.2 1.2 0 0 1 1.2-1.2z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:17px 20.75px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0),calc(1 + var(--culmen-icon-play,0)*-0.4))",
      },
      {
        d: "M19.95 3.75h0.2a1.2 1.2 0 0 1 1.2 1.2v14.7a1.2 1.2 0 0 1-1.2 1.2h-0.2a1.2 1.2 0 0 1-1.2-1.2v-14.7a1.2 1.2 0 0 1 1.2-1.2z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:17px 20.75px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0),calc(1 + var(--culmen-icon-play,0)*-0.4))",
      },
    ],
  },
  goal: {
    name: "goal",
    paths: [
      {
        d: "M2.75 20.25L9.4 10.3a1.6 1.6 0 0 1 2.7 0l1.4 2.2 0.9-1.1a1.5 1.5 0 0 1 2.5 0l3.85 6.9a1.6 1.6 0 0 1-1.4 2.4z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M10.75 6.6V2.4l5.25 2.1-5.25 2.1",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  launch: {
    name: "launch",
    paths: [
      {
        d: "M19.9 3.3a0.9 0.9 0 0 1 0.85 0.85c0.25 4.9-1.65 8.7-6.2 11.5l-1.2 0.7a1.4 1.4 0 0 1-1.7-0.2l-3.8-3.8a1.4 1.4 0 0 1-0.2-1.7l0.7-1.2C11.2 4.95 15 3.05 19.9 3.3z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M8.2 9.6L5.3 9.6C4.95 9.61 4.63 9.8 4.45 10.1L2.85 12.85M14.4 15.8L14.4 18.7C14.39 19.05 14.2 19.37 13.9 19.55L11.15 21.15",
      },
      {
        d: "M13.3 9a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*1.5px),calc(var(--culmen-icon-play,0)*-1.5px))",
      },
      {
        d: "M6.4 16.1c-1.6 0.6-2.6 2.2-2.9 4.4 2.2-0.3 3.8-1.3 4.4-2.9",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*1.5px),calc(var(--culmen-icon-play,0)*-1.5px))",
      },
    ],
  },
  streak: {
    name: "streak",
    paths: [
      {
        d: "M12.6 2.9c0.5 3.6 5.9 5.5 5.9 11.2a6.6 6.6 0 0 1-13.2 0.1c0-2.6 1.2-4.3 2.3-5.6 0.5-0.6 1.3-0.3 1.5 0.4 0.3 1 0.8 1.6 1.5 1.9C10.3 7.6 10.3 5 11.4 3c0.3-0.55 1.1-0.6 1.2-0.1z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M9.4 15.4a2.75 2.75 0 0 0 2.75 2.4",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  achievement: {
    name: "achievement",
    paths: [
      {
        d: "M5.5 9.25a6.5 6.5 0 1 0 13 0 6.5 6.5 0 1 0-13 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M8.3 14.6L6.9 20.4a0.7 0.7 0 0 0 1 0.8L12 19l4.1 2.2a0.7 0.7 0 0 0 1-0.8l-1.4-5.8" },
      {
        d: "M11.54 6.77A0.5 0.5 0 0 1 12.46 6.77L12.93 7.82A0.3 0.3 0 0 0 13.17 7.99L14.32 8.12A0.5 0.5 0 0 1 14.6 8.99L13.74 9.76A0.3 0.3 0 0 0 13.65 10.04L13.89 11.17A0.5 0.5 0 0 1 13.15 11.71L12.15 11.14A0.3 0.3 0 0 0 11.85 11.14L10.85 11.71A0.5 0.5 0 0 1 10.11 11.17L10.35 10.04A0.3 0.3 0 0 0 10.26 9.76L9.4 8.99A0.5 0.5 0 0 1 9.68 8.12L10.83 7.99A0.3 0.3 0 0 0 11.07 7.82z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 9.3px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  recurring: {
    name: "recurring",
    paths: [
      {
        d: "M3.6 9.5C4.58 6.28 7.32 3.9 10.64 3.39C13.97 2.87 17.3 4.32 19.2 7.1M19.75 3.25L19.75 7.35L15.65 7.35M20.4 14.5C19.42 17.72 16.68 20.1 13.36 20.61C10.03 21.13 6.7 19.68 4.8 16.9M4.25 20.75L4.25 16.65L8.35 16.65",
      },
      {
        d: "M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  bag: {
    name: "bag",
    paths: [
      {
        d: "M7.4 3.75h9.2a2.6 2.6 0 0 1 2.6 2.35l1 11.5a2.9 2.9 0 0 1-2.9 3.15H6.7a2.9 2.9 0 0 1-2.9-3.15l1-11.5a2.6 2.6 0 0 1 2.6-2.35z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M8.5 8.75a3.5 3.5 0 0 0 7 0",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
      },
    ],
  },
  payment: {
    name: "payment",
    paths: [
      {
        d: "M6.25 4.75h11.5a3.75 3.75 0 0 1 3.75 3.75v7a3.75 3.75 0 0 1-3.75 3.75h-11.5a3.75 3.75 0 0 1-3.75-3.75v-7a3.75 3.75 0 0 1 3.75-3.75z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M2.5 9.5L21.5 9.5" },
      {
        d: "M7.2 12.6h2.8a1.2 1.2 0 0 1 1.2 1.2v1a1.2 1.2 0 0 1-1.2 1.2h-2.8a1.2 1.2 0 0 1-1.2-1.2v-1a1.2 1.2 0 0 1 1.2-1.2z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
      },
    ],
  },
  receipt: {
    name: "receipt",
    paths: [
      {
        d: "M5.25 4.6A1.6 1.6 0 0 1 6.85 3h10.3a1.6 1.6 0 0 1 1.6 1.6v15.2a0.8 0.8 0 0 1-1.25 0.65l-1.7-1.15-1.9 1.3-1.9-1.3-1.9 1.3-1.9-1.3-1.7 1.15a0.8 0.8 0 0 1-1.25-0.65z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M9 7.75h6M9 12h6",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  wallet: {
    name: "wallet",
    paths: [
      {
        d: "M5.75 5h11A2.75 2.75 0 0 1 19.5 7.75V8.5a2.25 2.25 0 0 1 1.75 2.2v6.55A2.75 2.75 0 0 1 18.5 20H5.75a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M6.5 8.75L14.5 8.75" },
      {
        d: "M15.4 14.2a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
        style:
          "transform-origin:16.9px 14.2px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  gift: {
    name: "gift",
    paths: [
      {
        d: "M4 11h16v6.5A3.25 3.25 0 0 1 16.75 20.75h-9.5A3.25 3.25 0 0 1 4 17.5zM4.35 6.75h15.3a1.6 1.6 0 0 1 1.6 1.6v1.05a1.6 1.6 0 0 1-1.6 1.6h-15.3a1.6 1.6 0 0 1-1.6-1.6v-1.05a1.6 1.6 0 0 1 1.6-1.6z",
        fill: "var(--culmen-icon-body,none)",
        stroke: "none",
      },
      {
        d: "M9.03 20.75L7.25 20.75C5.46 20.75 4 19.29 4 17.5L4 11L9 11M15 11L20 11L20 17.5C20 19.29 18.54 20.75 16.75 20.75L14.97 20.75M19.65 6.75C20.07 6.75 20.48 6.92 20.78 7.22C21.08 7.52 21.25 7.93 21.25 8.35L21.25 9.4C21.25 9.82 21.08 10.23 20.78 10.53C20.48 10.83 20.07 11 19.65 11L15.19 11M8.81 11L4.35 11C3.47 11 2.75 10.28 2.75 9.4L2.75 8.35C2.75 7.47 3.47 6.75 4.35 6.75",
      },
      {
        d: "M12 11v9.75M12 6.75C9.6 6.75 7 6.2 7 4.5c0-1 0.8-1.75 1.85-1.75C10.8 2.75 12 5 12 6.75zM12 6.75c2.4 0 5-0.55 5-2.25 0-1-0.8-1.75-1.85-1.75C13.2 2.75 12 5 12 6.75z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  delivery: {
    name: "delivery",
    style:
      "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*1.5px),calc(var(--culmen-icon-play,0)*0px))",
    paths: [
      {
        d: "M2.75 7.25a2.5 2.5 0 0 1 2.5-2.5h7a2.5 2.5 0 0 1 2.5 2.5v9.5h-9.5a2.5 2.5 0 0 1-2.5-2.5zM14.75 9h2.4a2.5 2.5 0 0 1 2.1 1.15l1.5 2.3a2.5 2.5 0 0 1 0.4 1.35v1.2a1.75 1.75 0 0 1-1.75 1.75h-4.65z",
        fill: "var(--culmen-icon-body,none)",
        stroke: "none",
      },
      {
        d: "M3.43 15.96C3.01 15.51 2.75 14.91 2.75 14.25L2.75 7.25C2.75 5.87 3.87 4.75 5.25 4.75L12.25 4.75C13.63 4.75 14.75 5.87 14.75 7.25L14.75 14.38M13.17 16.75L10.99 16.75M14.75 14.49L14.75 9L17.15 9C18 9 18.79 9.43 19.25 10.15L20.75 12.45C21.01 12.85 21.15 13.32 21.15 13.8L21.15 15C21.15 15.42 21 15.82 20.74 16.13",
      },
      {
        d: "M5.1 17.75a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 1 0-3.8 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
      },
      {
        d: "M15.2 17.75a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 1 0-3.8 0z",
        fill: "var(--culmen-icon-peak,currentColor)",
        stroke: "none",
      },
    ],
  },
  dollar: {
    name: "dollar",
    paths: [
      {
        d: "M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M14.7 9.7c-0.3-1.1-1.35-1.7-2.7-1.7-1.6 0-2.75 0.8-2.75 2 0 3 5.5 1.3 5.5 4.2 0 1.2-1.15 2-2.75 2-1.35 0-2.4-0.6-2.7-1.7M12 6.3V8M12 16.2v1.7",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  invoice: {
    name: "invoice",
    paths: [
      {
        d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M8.25 7.25L11.25 7.25" },
      {
        d: "M14.2 11.9c-0.3-0.8-1.1-1.2-2.2-1.2-1.3 0-2.2 0.6-2.2 1.5 0 2.2 4.4 1 4.4 3.1 0 0.9-0.9 1.5-2.2 1.5-1.1 0-1.9-0.4-2.2-1.2",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  refund: {
    name: "refund",
    paths: [
      {
        d: "M4.4 7.6C6.73 3.79 11.52 2.29 15.61 4.1C19.69 5.91 21.8 10.47 20.53 14.76C19.27 19.04 15.02 21.73 10.61 21.03C6.19 20.33 2.98 16.47 3.1 12M3.9 3.6L3.9 7.5L6.9 7.5",
      },
      {
        d: "M14.6 10c-0.3-0.95-1.2-1.5-2.4-1.5-1.4 0-2.4 0.7-2.4 1.75 0 2.55 4.8 1.15 4.8 3.6 0 1.05-1 1.75-2.4 1.75-1.2 0-2.1-0.55-2.4-1.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  subscription: {
    name: "subscription",
    paths: [
      {
        d: "M3.6 9.5C4.58 6.28 7.32 3.9 10.64 3.39C13.97 2.87 17.3 4.32 19.2 7.1M19.75 3.9L19.75 7.1L16.65 7.1M20.4 14.5C19.42 17.72 16.68 20.1 13.36 20.61C10.03 21.13 6.7 19.68 4.8 16.9M4.25 20.1L4.25 16.9L7.35 16.9",
      },
      {
        d: "M14.4 10c-0.3-0.95-1.2-1.5-2.4-1.5-1.4 0-2.4 0.7-2.4 1.75 0 2.55 4.8 1.15 4.8 3.6 0 1.05-1 1.75-2.4 1.75-1.2 0-2.1-0.55-2.4-1.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  location: {
    name: "location",
    paths: [
      {
        d: "M12 2.9a7.75 7.75 0 0 1 7.75 7.75c0 4.3-3.6 7.9-6.2 10a2.5 2.5 0 0 1-3.1 0c-2.6-2.1-6.2-5.7-6.2-10A7.75 7.75 0 0 1 12 2.9z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M9.1 10.5a2.9 2.9 0 1 0 5.8 0 2.9 2.9 0 1 0-5.8 0z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 10.5px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  map: {
    name: "map",
    paths: [
      {
        d: "M3 7.4a2 2 0 0 1 1.25-1.85l3.6-1.45a2 2 0 0 1 1.45 0l5.4 2.1a2 2 0 0 0 1.45 0l2.9-1.15A1.45 1.45 0 0 1 21 6.4v10.2a2 2 0 0 1-1.25 1.85l-3.6 1.45a2 2 0 0 1-1.45 0l-5.4-2.1a2 2 0 0 0-1.45 0l-2.9 1.15A1.45 1.45 0 0 1 3 17.6z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M8.6 4L8.6 17.7" },
      {
        d: "M15.25 10.2v5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  compass: {
    name: "compass",
    paths: [
      {
        d: "M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M15.25 7.83A0.7 0.7 0 0 1 16.17 8.75L14.01 13.65A0.7 0.7 0 0 1 13.65 14.01L8.75 16.17A0.7 0.7 0 0 1 7.83 15.25L9.99 10.35A0.7 0.7 0 0 1 10.35 9.99z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style: "transform-origin:12px 12px;transform:rotate(calc(var(--culmen-icon-play,0)*45deg))",
      },
    ],
  },
  navigation: {
    name: "navigation",
    paths: [
      {
        d: "M10.63 4.68A1.5 1.5 0 0 1 13.37 4.68L19.2 17.79A1.5 1.5 0 0 1 17.2 19.77L12.62 17.68A1.5 1.5 0 0 0 11.38 17.68L6.8 19.77A1.5 1.5 0 0 1 4.8 17.79z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  globe: {
    name: "globe",
    paths: [
      {
        d: "M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M12 2.75c2.4 2.4 3.75 5.6 3.75 9.25S14.4 18.85 12 21.25C9.6 18.85 8.25 15.65 8.25 12S9.6 5.15 12 2.75zM2.75 12h18.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*-0.22),calc(1 + var(--culmen-icon-play,0)*0))",
      },
    ],
  },
  building: {
    name: "building",
    paths: [
      {
        d: "M6.55 2.75h5.4a2.8 2.8 0 0 1 2.8 2.8v12.9a2.8 2.8 0 0 1-2.8 2.8h-5.4a2.8 2.8 0 0 1-2.8-2.8v-12.9a2.8 2.8 0 0 1 2.8-2.8zM14.75 9.25h2.75a2.75 2.75 0 0 1 2.75 2.75v6.5a2.75 2.75 0 0 1-2.75 2.75h-2.75z",
        fill: "var(--culmen-icon-body,none)",
        stroke: "none",
      },
      {
        d: "M6.27 21.24C5.63 21.17 5.03 20.89 4.57 20.43C4.04 19.9 3.75 19.19 3.75 18.45L3.75 5.55C3.75 4.81 4.04 4.1 4.57 3.57C5.1 3.04 5.81 2.75 6.55 2.75L11.95 2.75C12.69 2.75 13.4 3.04 13.93 3.57C14.46 4.1 14.75 4.81 14.75 5.55L14.75 18.45C14.75 19.19 14.46 19.9 13.93 20.43C13.47 20.89 12.87 21.17 12.23 21.24M14.75 9.25L17.5 9.25C19.02 9.25 20.25 10.48 20.25 12L20.25 18.5C20.25 20.02 19.02 21.25 17.5 21.25L14.75 21.25L14.75 9.25z",
      },
      { d: "M7.5 7L11 7M7.5 11L11 11" },
      {
        d: "M9.25 16.75v4.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  business: {
    name: "business",
    paths: [
      {
        d: "M6.5 7h11a3.75 3.75 0 0 1 3.75 3.75v5.75a3.75 3.75 0 0 1-3.75 3.75h-11a3.75 3.75 0 0 1-3.75-3.75v-5.75a3.75 3.75 0 0 1 3.75-3.75z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M8.25 7L8.25 6C8.25 4.76 9.26 3.75 10.5 3.75L13.5 3.75C14.74 3.75 15.75 4.76 15.75 6L15.75 7",
      },
      {
        d: "M6.75 13h10.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  education: {
    name: "education",
    paths: [
      {
        d: "M11.05 4.25a2.1 2.1 0 0 1 1.9 0l8 4.05a1 1 0 0 1 0 1.8l-8 4.05a2.1 2.1 0 0 1-1.9 0l-8-4.05a1 1 0 0 1 0-1.8z",
        fill: "var(--culmen-icon-body,none)",
      },
      { d: "M6.5 12.1L6.5 16.4C6.5 18.1 9 19.5 12 19.5C15 19.5 17.5 18.1 17.5 16.4L17.5 12.1" },
      {
        d: "M21 13.6v4",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
  sun: {
    name: "sun",
    paths: [
      {
        d: "M12 2.5L12 3.75M12 20.25L12 21.5M2.5 12L3.75 12M20.25 12L21.5 12M5.3 5.3L6.15 6.15M17.85 17.85L18.7 18.7M5.3 18.7L6.15 17.85M17.85 6.15L18.7 5.3",
      },
      {
        d: "M7.8 12a4.2 4.2 0 1 0 8.4 0 4.2 4.2 0 1 0-8.4 0z",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  moon: {
    name: "moon",
    paths: [
      {
        d: "M10.4 3.6a0.9 0.9 0 0 1 1 1.3 6.9 6.9 0 0 0 8.7 9.7 0.9 0.9 0 0 1 1.1 1.15A8.9 8.9 0 1 1 10.4 3.6z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M17.5 3.5v4.5M15.25 5.75h4.5",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:17.5px 5.75px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
      },
    ],
  },
  weather: {
    name: "weather",
    paths: [
      {
        d: "M6.7 20.75a3.6 3.6 0 0 1-0.4-7.2 4.6 4.6 0 0 1 8.9 0.85 3.2 3.2 0 0 1 0.4 6.35z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M12.55 7.6a3.1 3.1 0 1 1 5.85 2M15.5 2.7v0.2M21.2 8.1h0.2M19.45 4.25l0.15-0.15M11.55 4.25l-0.15-0.15",
        stroke: "var(--culmen-icon-peak,currentColor)",
        style:
          "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
      },
    ],
  },
  health: {
    name: "health",
    paths: [
      {
        d: "M12 20.7a2 2 0 0 1-1.1-0.33C6.2 17.3 2.75 13.7 2.75 9.2A5.15 5.15 0 0 1 12 6.15a5.15 5.15 0 0 1 9.25 3.05c0 4.5-3.45 8.1-8.15 11.17a2 2 0 0 1-1.1 0.33z",
        fill: "var(--culmen-icon-body,none)",
      },
      {
        d: "M6.9 12.1h2l1.7-3 2.5 5.3 1.6-2.3h2.4",
        stroke: "var(--culmen-icon-peak,currentColor)",
        pathLength: "1",
        style:
          "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:calc(var(--culmen-icon-play,0)*1.1px)",
      },
    ],
  },
};
