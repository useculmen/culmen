import type { IconDrawing } from "./drawing.ts";

export const addIcon: IconDrawing = {
  name: "add",
  style: "transform-origin:12px 12px;transform:rotate(calc(var(--culmen-icon-play,0)*45deg))",
  paths: [{ d: "M12 4v16M4 12h16", "stroke-width": "2.25" }],
};
export const addCircleIcon: IconDrawing = {
  name: "add-circle",
  paths: [
    {
      d: "M4.84 4.84C3.67 6.01 2.77 7.43 2.29 9.03C1.63 11.24 1.73 13.75 2.62 15.89C3.13 17.12 3.9 18.22 4.84 19.16C6.01 20.33 7.43 21.23 9.03 21.71C11.24 22.37 13.75 22.27 15.89 21.38C17.12 20.87 18.22 20.1 19.16 19.16C20.1 18.22 20.87 17.12 21.38 15.89C22.27 13.75 22.37 11.24 21.71 9.03C21.23 7.43 20.33 6.01 19.16 4.84C18.22 3.9 17.12 3.13 15.89 2.62C13.75 1.73 11.24 1.63 9.03 2.29C7.43 2.77 6.01 3.67 4.84 4.84zM14.33 9.68L14.33 7.9C14.32 6.63 13.27 5.57 12 5.58C10.73 5.58 9.68 6.63 9.68 7.9L9.68 9.68L7.9 9.68C6.63 9.68 5.58 10.73 5.58 12C5.58 13.27 6.63 14.32 7.9 14.33L9.68 14.33L9.68 16.1C9.68 17.37 10.73 18.43 12 18.43C13.27 18.43 14.32 17.37 14.33 16.1L14.33 14.33L16.1 14.33C17.37 14.32 18.43 13.27 18.43 12C18.43 10.73 17.37 9.68 16.1 9.68L14.33 9.68z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M12 7.9v8.2M7.9 12h8.2",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const removeIcon: IconDrawing = {
  name: "remove",
  style:
    "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
  paths: [{ d: "M4 12h16", "stroke-width": "2.25" }],
};
export const closeIcon: IconDrawing = {
  name: "close",
  style: "transform-origin:12px 12px;transform:rotate(calc(var(--culmen-icon-play,0)*45deg))",
  paths: [{ d: "M5.5 5.5l13 13M18.5 5.5l-13 13", "stroke-width": "2.25" }],
};
export const closeCircleIcon: IconDrawing = {
  name: "close-circle",
  paths: [
    {
      d: "M4.84 4.84C3.67 6.01 2.77 7.43 2.29 9.03C1.63 11.24 1.73 13.75 2.62 15.89C3.13 17.12 3.9 18.22 4.84 19.16C6.01 20.33 7.43 21.23 9.03 21.71C11.24 22.37 13.75 22.27 15.89 21.38C17.12 20.87 18.22 20.1 19.16 19.16C20.1 18.22 20.87 17.12 21.38 15.89C22.27 13.75 22.37 11.24 21.71 9.03C21.23 7.43 20.33 6.01 19.16 4.84C18.22 3.9 17.12 3.13 15.89 2.62C13.75 1.73 11.24 1.63 9.03 2.29C7.43 2.77 6.01 3.67 4.84 4.84zM15.29 12L16.54 10.74C17.47 9.8 17.44 8.24 16.44 7.36C15.53 6.55 14.12 6.6 13.26 7.46L12 8.71L10.74 7.46C9.84 6.57 8.36 6.55 7.46 7.46C6.55 8.36 6.57 9.84 7.46 10.74L8.71 12L7.46 13.26C6.57 14.16 6.55 15.64 7.46 16.54C8.36 17.45 9.84 17.43 10.74 16.54L12 15.29L13.26 16.54C14.16 17.43 15.64 17.45 16.54 16.54C17.45 15.64 17.43 14.16 16.54 13.26L15.29 12z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M9.1 9.1l5.8 5.8M14.9 9.1l-5.8 5.8",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const checkIcon: IconDrawing = {
  name: "check",
  paths: [
    {
      d: "M4.25 12.9l5.1 5.1L19.75 6.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const checkAllIcon: IconDrawing = {
  name: "check-all",
  paths: [
    {
      d: "M7.56 15L7.11 15.51L3.55 11.95C3.12 11.54 2.44 11.52 1.99 11.92C1.52 12.35 1.52 13.09 1.95 13.55L6.35 17.95C6.81 18.39 7.54 18.38 7.98 17.91L9.16 16.6L7.56 15zM12.26 13.13L16.59 8.3C17 7.82 16.96 7.08 16.46 6.68C15.99 6.3 15.31 6.36 14.91 6.8L10.67 11.53L12.26 13.13z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M8.6 12.75l4.4 4.4 8.6-9.6",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const searchIcon: IconDrawing = {
  name: "search",
  style:
    "transform-origin:10.25px 10.25px;transform:rotate(calc(var(--culmen-icon-play,0)*-14deg))",
  paths: [
    {
      d: "M16.86 15.6C16.29 15.86 15.86 16.29 15.6 16.86C14.83 17.45 14.04 17.95 13.12 18.28C10.64 19.15 7.73 18.83 5.55 17.35C3.94 16.25 2.66 14.62 2.1 12.75C1.55 10.89 1.63 8.78 2.37 6.99C2.8 5.95 3.45 5.03 4.24 4.24C5.03 3.45 5.95 2.8 6.99 2.37C8.78 1.63 10.89 1.55 12.75 2.1C14.62 2.66 16.25 3.94 17.35 5.55C18.83 7.73 19.15 10.64 18.28 13.12C17.95 14.04 17.45 14.83 16.86 15.6zM4.75 10.25C4.75 13.26 7.24 15.75 10.25 15.75C13.26 15.75 15.75 13.26 15.75 10.25C15.75 7.24 13.26 4.75 10.25 4.75C7.24 4.75 4.75 7.24 4.75 10.25z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M17.75 17.75L20.9 20.9",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
    },
  ],
};
export const filterIcon: IconDrawing = {
  name: "filter",
  paths: [
    { d: "M2.75 6h18.5", "stroke-width": "2.25" },
    {
      d: "M6.25 12.25h11.5M10 18.5h4",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
    },
  ],
};
export const filterOffIcon: IconDrawing = {
  name: "filter-off",
  paths: [
    {
      d: "M1.94 5.22C1.28 5.95 1.78 7.11 2.75 7.13L3.84 7.13L1.94 5.22zM7.84 11.13L6.25 11.13C5.64 11.13 5.13 11.63 5.13 12.25C5.13 12.87 5.64 13.37 6.25 13.38L10.09 13.38L7.84 11.13zM16.66 13.38L14.41 11.13L17.75 11.13C18.36 11.13 18.88 11.63 18.88 12.25C18.88 12.87 18.36 13.37 17.75 13.38L16.66 13.38zM14.09 17.38L15.12 18.41C15.17 19.06 14.65 19.62 14 19.63L10 19.63C9.39 19.62 8.88 19.12 8.88 18.5C8.88 17.88 9.39 17.38 10 17.38L14 17.38L14.09 17.38zM10.41 7.13L8.16 4.88L21.25 4.88C21.86 4.88 22.38 5.38 22.38 6C22.38 6.62 21.86 7.12 21.25 7.13L10.41 7.13z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M3.5 3.5l17 17",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const sortIcon: IconDrawing = {
  name: "sort",
  paths: [
    { d: "M7 19.5v-15M3.75 7.75L7 4.5l3.25 3.25", "stroke-width": "2.25" },
    {
      d: "M17 4.5v15M13.75 16.25L17 19.5l3.25-3.25",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
    },
  ],
};
export const sortAscendingIcon: IconDrawing = {
  name: "sort-ascending",
  paths: [
    { d: "M3.25 6h5M3.25 12h7M3.25 18h9", "stroke-width": "2.25" },
    {
      d: "M17.5 19V5M14.25 8.25L17.5 5l3.25 3.25",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
    },
  ],
};
export const sortDescendingIcon: IconDrawing = {
  name: "sort-descending",
  paths: [
    { d: "M3.25 6h9M3.25 12h7M3.25 18h5", "stroke-width": "2.25" },
    {
      d: "M17.5 5v14M14.25 15.75L17.5 19l3.25-3.25",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
    },
  ],
};
export const refreshIcon: IconDrawing = {
  name: "refresh",
  style: "transform-origin:12px 12px;transform:rotate(calc(var(--culmen-icon-play,0)*45deg))",
  paths: [
    { d: "M20.25 12a8.25 8.25 0 0 1-14.4 5.5M5.6 21.4v-4.1h4.1", "stroke-width": "2.25" },
    {
      d: "M3.75 12a8.25 8.25 0 0 1 14.4-5.5M18.4 2.6v4.1h-4.1",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
    },
  ],
};
export const undoIcon: IconDrawing = {
  name: "undo",
  style:
    "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
  paths: [
    {
      d: "M8.75 4.5L3.75 9.5l5 5M3.75 9.5h11.25a5.12 5.12 0 0 1 0 10.25H9",
      "stroke-width": "2.25",
    },
  ],
};
export const redoIcon: IconDrawing = {
  name: "redo",
  style:
    "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
  paths: [
    { d: "M15.25 4.5l5 5-5 5M20.25 9.5H9a5.12 5.12 0 0 0 0 10.25h6", "stroke-width": "2.25" },
  ],
};
export const shareIcon: IconDrawing = {
  name: "share",
  paths: [
    {
      d: "M6.38 8.67C4.97 8.92 3.74 9.81 3.18 11.17C2.96 11.68 2.9 12.2 2.88 12.75L2.88 17.5C2.89 17.92 2.93 18.31 3.04 18.71C3.39 19.87 4.3 20.86 5.42 21.32C5.93 21.54 6.45 21.6 7 21.63L17 21.63C17.55 21.6 18.07 21.54 18.58 21.32C19.7 20.86 20.61 19.87 20.96 18.71C21.07 18.31 21.11 17.92 21.13 17.5L21.13 12.75C21.1 12.2 21.04 11.68 20.82 11.17C20.26 9.81 19.03 8.92 17.62 8.67C16.75 9.61 15.27 9.67 14.33 8.81L14.33 14.75C14.32 16.02 13.27 17.08 12 17.08C10.73 17.08 9.68 16.02 9.68 14.75L9.68 8.81C8.73 9.67 7.25 9.61 6.38 8.67z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M12 14.75V3.5M8.1 7.1L12 3.25l3.9 3.85",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
    },
  ],
};
export const externalLinkIcon: IconDrawing = {
  name: "external-link",
  paths: [
    {
      d: "M10.25 4.5h-3A3.75 3.75 0 0 0 3.5 8.25v8.5a3.75 3.75 0 0 0 3.75 3.75h8.5a3.75 3.75 0 0 0 3.75-3.75v-3",
      "stroke-width": "2.25",
    },
    {
      d: "M14.25 3.5h6.25v6.25M20 4l-8 8",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*1.5px),calc(var(--culmen-icon-play,0)*-1.5px))",
    },
  ],
};
export const linkIcon: IconDrawing = {
  name: "link",
  paths: [
    {
      d: "M9.25 7.25H7.5a4.75 4.75 0 0 0 0 9.5h1.75M14.75 7.25h1.75a4.75 4.75 0 0 1 0 9.5h-1.75",
      "stroke-width": "2.25",
    },
    {
      d: "M8.75 12h6.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const unlinkIcon: IconDrawing = {
  name: "unlink",
  paths: [
    {
      d: "M9.68 6.61C9.46 6.31 9.12 6.13 8.75 6.13L7.5 6.13C6.72 6.16 5.98 6.25 5.24 6.56C3.28 7.37 1.85 9.28 1.65 11.4C1.56 12.37 1.68 13.36 2.06 14.26C2.64 15.66 3.84 16.86 5.24 17.44C5.98 17.75 6.72 17.84 7.5 17.88L8.75 17.88C9.12 17.87 9.46 17.69 9.68 17.39C9.7 17.11 9.76 16.85 9.86 16.58C9.78 16.04 9.31 15.63 8.75 15.63L7.5 15.63C7.14 15.61 6.79 15.58 6.44 15.48C5.42 15.17 4.55 14.37 4.14 13.39C3.85 12.68 3.82 11.9 3.93 11.15C4.03 10.46 4.28 9.78 4.78 9.28C5.52 8.54 6.51 8.44 7.5 8.38L8.75 8.38C9.31 8.37 9.78 7.96 9.86 7.42C9.76 7.15 9.7 6.89 9.68 6.61zM14.14 7.42C14.23 7.96 14.69 8.37 15.25 8.38L16.5 8.38C17.49 8.44 18.48 8.54 19.22 9.28C19.72 9.78 19.97 10.46 20.07 11.15C20.18 11.9 20.15 12.68 19.86 13.39C19.45 14.37 18.58 15.17 17.56 15.48C17.21 15.58 16.86 15.61 16.5 15.63L15.25 15.63C14.69 15.63 14.23 16.04 14.14 16.58C14.24 16.85 14.3 17.11 14.32 17.39C14.54 17.69 14.88 17.87 15.25 17.88L16.5 17.88C17.28 17.84 18.02 17.75 18.76 17.44C20.16 16.86 21.36 15.66 21.94 14.26C22.32 13.36 22.44 12.37 22.35 11.4C22.15 9.28 20.72 7.37 18.76 6.56C18.02 6.25 17.28 6.16 16.5 6.13L15.25 6.13C14.88 6.13 14.54 6.31 14.32 6.61C14.3 6.89 14.24 7.15 14.14 7.42z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M12 3.25v3.25M12 17.5v3.25",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const maximizeIcon: IconDrawing = {
  name: "maximize",
  paths: [
    { d: "M10 20.25H3.75V14M4.25 19.75l5.5-5.5", "stroke-width": "2.25" },
    {
      d: "M14 3.75h6.25V10M19.75 4.25l-5.5 5.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*1.5px),calc(var(--culmen-icon-play,0)*-1.5px))",
    },
  ],
};
export const minimizeIcon: IconDrawing = {
  name: "minimize",
  paths: [
    { d: "M3.75 14H10v6.25M9.5 14.5l-5.75 5.75", "stroke-width": "2.25" },
    {
      d: "M20.25 10H14V3.75M14.5 9.5l5.75-5.75",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:20px 4px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const fullscreenIcon: IconDrawing = {
  name: "fullscreen",
  paths: [
    {
      d: "M3.5 9V7.25A3.75 3.75 0 0 1 7.25 3.5H9M9 20.5H7.25a3.75 3.75 0 0 1-3.75-3.75V15M20.5 15v1.75a3.75 3.75 0 0 1-3.75 3.75H15",
      "stroke-width": "2.25",
    },
    {
      d: "M15 3.5h1.75a3.75 3.75 0 0 1 3.75 3.75V9",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const exitFullscreenIcon: IconDrawing = {
  name: "exit-fullscreen",
  paths: [
    {
      d: "M9 3.5v1.75A3.75 3.75 0 0 1 5.25 9H3.5M9 20.5v-1.75A3.75 3.75 0 0 0 5.25 15H3.5M15 20.5v-1.75A3.75 3.75 0 0 1 18.75 15h1.75",
      "stroke-width": "2.25",
    },
    {
      d: "M15 3.5v1.75A3.75 3.75 0 0 0 18.75 9h1.75",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:21px 3px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const zoomInIcon: IconDrawing = {
  name: "zoom-in",
  paths: [
    { d: "M3 10.25a7.25 7.25 0 1 0 14.5 0 7.25 7.25 0 1 0-14.5 0z", "stroke-width": "3" },
    { d: "M15.5 15.5l5.4 5.4", "stroke-width": "2.25" },
    {
      d: "M10.25 7.4v5.7M7.4 10.25h5.7",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:10.25px 10.25px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const zoomOutIcon: IconDrawing = {
  name: "zoom-out",
  paths: [
    { d: "M3 10.25a7.25 7.25 0 1 0 14.5 0 7.25 7.25 0 1 0-14.5 0z", "stroke-width": "3" },
    { d: "M15.5 15.5l5.4 5.4", "stroke-width": "2.25" },
    {
      d: "M7.4 10.25h5.7",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const moreHorizontalIcon: IconDrawing = {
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
};
export const moreVerticalIcon: IconDrawing = {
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
};
export const menuIcon: IconDrawing = {
  name: "menu",
  paths: [
    { d: "M3.5 6h17M3.5 18h17", "stroke-width": "2.25" },
    {
      d: "M3.5 12h11",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    },
  ],
};
export const dragHandleIcon: IconDrawing = {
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
};
export const settingsIcon: IconDrawing = {
  name: "settings",
  style: "transform-origin:12px 12px;transform:rotate(calc(var(--culmen-icon-play,0)*45deg))",
  paths: [
    {
      d: "M14.29 3.62C13.85 3.01 13.34 2.38 12.6 2.12C11.72 1.83 10.89 2.26 10.3 2.91C10.06 3.19 9.86 3.49 9.65 3.79C9.47 4.06 9.22 4.46 8.88 4.54C8.35 4.66 7.76 4.45 7.24 4.38C6.35 4.28 5.33 4.39 4.76 5.17C4.25 5.89 4.35 6.82 4.49 7.64C4.56 7.99 4.67 8.4 4.59 8.77C4.49 9.19 3.94 9.48 3.62 9.71C3.01 10.15 2.38 10.66 2.12 11.4C1.83 12.28 2.26 13.11 2.91 13.7C3.19 13.94 3.49 14.14 3.79 14.35C4.06 14.53 4.46 14.78 4.54 15.12C4.66 15.65 4.45 16.24 4.38 16.76C4.28 17.65 4.39 18.67 5.17 19.24C5.89 19.75 6.82 19.65 7.64 19.51C7.99 19.44 8.4 19.33 8.77 19.41C9.19 19.51 9.48 20.06 9.71 20.38C10.15 20.99 10.66 21.62 11.4 21.88C12.28 22.17 13.11 21.74 13.7 21.09C13.94 20.81 14.14 20.51 14.35 20.21C14.53 19.94 14.78 19.54 15.12 19.46C15.65 19.34 16.24 19.55 16.76 19.62C17.65 19.72 18.67 19.61 19.24 18.83C19.75 18.11 19.65 17.18 19.51 16.36C19.44 16.01 19.33 15.6 19.41 15.23C19.51 14.81 20.06 14.52 20.38 14.29C20.99 13.85 21.62 13.34 21.88 12.6C22.17 11.72 21.74 10.89 21.09 10.3C20.81 10.06 20.51 9.86 20.21 9.65C19.94 9.47 19.54 9.22 19.46 8.88C19.34 8.35 19.55 7.76 19.62 7.24C19.72 6.35 19.61 5.33 18.83 4.76C18.11 4.25 17.18 4.35 16.36 4.49C16.01 4.56 15.6 4.67 15.23 4.59C14.81 4.49 14.52 3.94 14.29 3.62zM12 8.2C10.99 8.2 9.89 8.41 9.15 9.15C8.41 9.89 8.2 10.99 8.2 12C8.2 13.01 8.41 14.11 9.15 14.85C9.89 15.59 10.99 15.8 12 15.8C13.01 15.8 14.11 15.59 14.85 14.85C15.59 14.11 15.8 13.01 15.8 12C15.8 10.99 15.59 9.89 14.85 9.15C14.11 8.41 13.01 8.2 12 8.2z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M9.4 12a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
    },
  ],
};
export const adjustIcon: IconDrawing = {
  name: "adjust",
  paths: [
    {
      d: "M10.7 8.63L2.75 8.63C2.14 8.62 1.63 8.12 1.63 7.5C1.63 6.88 2.14 6.38 2.75 6.38L10.75 6.38C10.55 7.11 10.57 7.88 10.7 8.63zM18.25 6.38C18.45 7.12 18.45 7.88 18.25 8.63L21.25 8.63C21.86 8.62 22.38 8.12 22.38 7.5C22.38 6.88 21.86 6.38 21.25 6.38L18.25 6.38zM5.75 15.38L2.75 15.38C2.14 15.38 1.63 15.88 1.63 16.5C1.63 17.12 2.14 17.62 2.75 17.63L5.7 17.63C5.57 16.88 5.55 16.11 5.75 15.38zM13.3 17.63L21.25 17.63C21.86 17.62 22.38 17.12 22.38 16.5C22.38 15.88 21.86 15.38 21.25 15.38L13.25 15.38C13.45 16.11 13.43 16.88 13.3 17.63z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M11.8 7.5a2.7 2.7 0 1 0 5.4 0 2.7 2.7 0 1 0-5.4 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*-1.1px),calc(var(--culmen-icon-play,0)*0px))",
    },
    {
      d: "M6.8 16.5a2.7 2.7 0 1 0 5.4 0 2.7 2.7 0 1 0-5.4 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*1.1px),calc(var(--culmen-icon-play,0)*0px))",
    },
  ],
};
export const loginIcon: IconDrawing = {
  name: "login",
  paths: [
    {
      d: "M13 3.5h3.75a3.75 3.75 0 0 1 3.75 3.75v9.5a3.75 3.75 0 0 1-3.75 3.75H13",
      "stroke-width": "2.25",
    },
    {
      d: "M3.5 12h11M10.5 8l4 4-4 4",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    },
  ],
};
export const logoutIcon: IconDrawing = {
  name: "logout",
  paths: [
    {
      d: "M11 3.5H7.25A3.75 3.75 0 0 0 3.5 7.25v9.5a3.75 3.75 0 0 0 3.75 3.75H11",
      "stroke-width": "2.25",
    },
    {
      d: "M9.5 12h11M16.5 8l4 4-4 4",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    },
  ],
};
export const pinIcon: IconDrawing = {
  name: "pin",
  style:
    "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
  paths: [
    {
      d: "M8.3 2.9h7.4a0.8 0.8 0 0 1 0.8 0.95l-0.95 5.3 2.7 3.2a1.2 1.2 0 0 1-0.9 2H6.65a1.2 1.2 0 0 1-0.9-2l2.7-3.2-0.95-5.3a0.8 0.8 0 0 1 0.8-0.95z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    { d: "M12 17.75v3.4", stroke: "var(--culmen-icon-peak,currentColor)", "stroke-width": "2.25" },
  ],
};
export const unpinIcon: IconDrawing = {
  name: "unpin",
  paths: [
    {
      d: "M6.64 9.93L5.09 11.78C4.84 12.1 4.62 12.42 4.56 12.83C4.44 13.6 4.85 14.5 5.5 14.92C5.86 15.15 6.24 15.2 6.65 15.23L11.94 15.23L6.64 9.93zM18.31 15.02C19.07 14.61 19.57 13.7 19.44 12.83C19.38 12.42 19.16 12.1 18.91 11.78L16.48 8.9L17.36 4.01C17.51 2.95 16.78 2.06 15.7 2.03L8.31 2.03C7.5 2.05 6.83 2.56 6.64 3.35L18.31 15.02z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M10.89 14.18L10.88 14.35L10.88 21.15C10.88 21.76 11.38 22.28 12 22.28C12.62 22.28 13.12 21.76 13.13 21.15L13.13 16.41L10.89 14.18z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M3.5 3.5l17 17",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const bookmarkIcon: IconDrawing = {
  name: "bookmark",
  paths: [
    {
      d: "M17 2.03L7 2.03C6.71 2.04 6.44 2.06 6.16 2.14C5.35 2.38 4.66 3.02 4.34 3.8C4.19 4.15 4.14 4.52 4.13 4.9L4.13 19.38C4.14 19.78 4.18 20.14 4.39 20.49C4.77 21.14 5.59 21.57 6.34 21.53C6.74 21.5 7.06 21.33 7.4 21.12L12 17.96L16.59 21.11C16.92 21.32 17.25 21.49 17.65 21.52C18.4 21.57 19.23 21.14 19.61 20.5C19.82 20.15 19.86 19.79 19.88 19.4L19.88 4.9C19.82 4.12 19.75 3.33 19.16 2.74C18.57 2.15 17.78 2.08 17 2.03zM15 5.68L9 5.68C7.73 5.68 6.68 6.73 6.68 8C6.68 9.27 7.73 10.32 9 10.33L15 10.33C16.27 10.32 17.33 9.27 17.33 8C17.33 6.73 16.27 5.68 15 5.68z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M9 8h6",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const bookmarkOffIcon: IconDrawing = {
  name: "bookmark-off",
  paths: [
    {
      d: "M4.13 7.41L4.13 19.38C4.14 19.78 4.18 20.14 4.39 20.49C4.77 21.14 5.59 21.57 6.34 21.53C6.74 21.5 7.06 21.33 7.4 21.12L12 17.96L16.59 21.11C17.1 21.44 17.59 21.58 18.19 21.48L4.13 7.41zM19.88 16.59L19.88 4.9C19.82 4.12 19.75 3.33 19.16 2.74C18.57 2.15 17.78 2.08 17 2.03L7 2.03C6.51 2.04 6.08 2.14 5.64 2.36L19.88 16.59z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M3.5 3.5l17 17",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const favoriteIcon: IconDrawing = {
  name: "favorite",
  paths: [
    {
      d: "M12 20.4c-0.75 0-1.4-0.35-2-0.85C5.6 16 2.75 13 2.75 9.1a5.1 5.1 0 0 1 9.25-2.9 5.1 5.1 0 0 1 9.25 2.9c0 3.9-2.85 6.9-7.25 10.45-0.6 0.5-1.25 0.85-2 0.85z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const favoriteOffIcon: IconDrawing = {
  name: "favorite-off",
  paths: [
    {
      d: "M2.66 5.95C1.71 7.73 1.67 9.78 2.35 11.68C3.11 13.8 4.57 15.64 6.13 17.24C7.35 18.49 8.09 19.09 9.44 20.22C10.24 20.9 11.25 21.37 12.32 21.26C13.74 21.12 14.82 20.03 15.85 19.14L2.66 5.95zM19.13 15.84C19.72 15.1 19.93 14.86 20.44 14.07C21.6 12.28 22.36 10.21 22.05 8.05C21.92 7.14 21.6 6.26 21.05 5.52C20.28 4.48 19.14 3.85 17.94 3.46C16.89 3.12 15.75 3 14.67 3.24C13.91 3.42 13.21 3.77 12.61 4.26C12.39 4.43 12.2 4.64 12 4.82C11.27 4.14 10.54 3.57 9.56 3.3C8.56 3.02 7.6 3.13 6.6 3.31L19.13 15.84z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M3.5 3.5l17 17",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const starIcon: IconDrawing = {
  name: "star",
  paths: [
    {
      d: "M10.47 4.9A1.7 1.7 0 0 1 13.53 4.9L14.94 7.83A1.02 1.02 0 0 0 15.72 8.4L18.94 8.83A1.7 1.7 0 0 1 19.89 11.75L17.54 13.99A1.02 1.02 0 0 0 17.24 14.91L17.82 18.11A1.7 1.7 0 0 1 15.34 19.91L12.49 18.36A1.02 1.02 0 0 0 11.51 18.36L8.66 19.91A1.7 1.7 0 0 1 6.18 18.11L6.76 14.91A1.02 1.02 0 0 0 6.46 13.99L4.11 11.75A1.7 1.7 0 0 1 5.06 8.83L8.28 8.4A1.02 1.02 0 0 0 9.06 7.83z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const starHalfIcon: IconDrawing = {
  name: "star-half",
  paths: [
    {
      d: "M12.92 19.59C13.1 19.37 13.19 19.12 13.2 18.84L13.2 3.32C13.71 3.61 14.05 4 14.32 4.52L15.73 7.45C15.76 7.5 15.78 7.52 15.84 7.53L19.06 7.96C19.55 8.06 20 8.18 20.39 8.51C21.12 9.11 21.49 10.24 21.25 11.16C21.13 11.65 20.83 12.02 20.49 12.39L18.14 14.62C18.11 14.67 18.1 14.7 18.1 14.75L18.68 17.95C18.74 18.45 18.76 18.91 18.57 19.39C18.22 20.26 17.26 20.96 16.32 21.02C15.81 21.05 15.38 20.89 14.92 20.68L12.92 19.59z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M12 3.09A1.87 1.87 0 0 0 10.32 4.15L8.77 7.37A1.12 1.12 0 0 1 7.91 8L4.37 8.47A1.87 1.87 0 0 0 3.32 11.68L5.91 14.14A1.12 1.12 0 0 1 6.24 15.16L5.6 18.68A1.87 1.87 0 0 0 8.33 20.66L11.46 18.95A1.12 1.12 0 0 1 12 18.82z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const starOffIcon: IconDrawing = {
  name: "star-off",
  paths: [
    {
      d: "M4.71 8C4.38 8.09 4.07 8.18 3.78 8.38C2.94 8.95 2.5 10.17 2.75 11.16C2.87 11.65 3.16 12.02 3.51 12.38L5.86 14.62C5.89 14.67 5.9 14.7 5.9 14.75L5.32 17.95C5.26 18.45 5.24 18.91 5.43 19.39C5.78 20.26 6.74 20.96 7.68 21.02C8.19 21.05 8.63 20.89 9.08 20.68L11.93 19.13C11.98 19.11 12.02 19.11 12.07 19.13L14.92 20.68C15.33 20.87 15.72 21.02 16.18 21.02C16.62 21.02 17 20.87 17.39 20.68L4.71 8zM18.11 14.83C18.1 14.74 18.09 14.69 18.14 14.62L20.49 12.39C20.83 12.02 21.13 11.65 21.25 11.16C21.49 10.24 21.12 9.11 20.39 8.51C20 8.18 19.55 8.06 19.06 7.96L15.84 7.53C15.78 7.52 15.76 7.5 15.73 7.45L14.32 4.52C14.08 4.09 13.82 3.7 13.39 3.43C12.59 2.93 11.41 2.93 10.61 3.43C10.18 3.7 9.92 4.09 9.68 4.52L9.07 5.79L18.11 14.83z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M3.5 3.5l17 17",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const flagIcon: IconDrawing = {
  name: "flag",
  paths: [
    { d: "M4.5 21.25V2.75", "stroke-width": "2.25" },
    {
      d: "M8.2 4h10.3a1.25 1.25 0 0 1 1 2L17.6 8.6l1.9 2.6a1.25 1.25 0 0 1-1 2H8.2a0.7 0.7 0 0 1-0.7-0.7V4.7a0.7 0.7 0 0 1 0.7-0.7z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:7.5px 8.6px;transform:scale(calc(1 + var(--culmen-icon-play,0)*-0.22),calc(1 + var(--culmen-icon-play,0)*0))",
    },
  ],
};
export const tagIcon: IconDrawing = {
  name: "tag",
  style: "transform-origin:8px 8.2px;transform:rotate(calc(var(--culmen-icon-swing,0)*14deg))",
  paths: [
    {
      d: "M5.6 2.38C4.65 2.44 3.71 2.53 2.99 3.24C2.28 3.96 2.19 4.9 2.13 5.85L2.13 11.93C2.16 12.64 2.39 13.18 2.87 13.7L10.09 20.76C10.76 21.34 11.46 21.9 12.4 21.9C13.34 21.89 14.03 21.33 14.7 20.74L20.72 14.72C21.01 14.39 21.27 14.06 21.44 13.66C21.8 12.77 21.75 11.69 21.3 10.85C21.14 10.56 20.93 10.32 20.71 10.08L13.69 3.1C13.18 2.63 12.64 2.41 11.94 2.38L5.6 2.38zM5.1 8.2C5.1 7.43 5.26 6.59 5.83 6.03C6.39 5.46 7.23 5.3 8 5.3C8.77 5.3 9.61 5.46 10.18 6.03C10.74 6.59 10.9 7.43 10.9 8.2C10.9 8.97 10.74 9.81 10.18 10.38C9.61 10.94 8.77 11.1 8 11.1C7.23 11.1 6.39 10.94 5.83 10.38C5.26 9.81 5.1 8.97 5.1 8.2z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M6.3 8.2a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
    },
  ],
};
export const visibleIcon: IconDrawing = {
  name: "visible",
  paths: [
    {
      d: "M2.32 13.5C2.61 14.01 2.88 14.53 3.2 15.02C4.05 16.32 5.11 17.49 6.4 18.36C9.67 20.54 14.33 20.54 17.6 18.36C18.89 17.49 19.95 16.32 20.8 15.02C21.2 14.4 21.76 13.54 21.97 12.75C22.16 12 22.05 11.18 21.68 10.5C21.4 9.99 21.12 9.47 20.8 8.98C19.95 7.68 18.89 6.51 17.6 5.64C14.33 3.46 9.67 3.46 6.4 5.64C5.11 6.51 4.05 7.68 3.2 8.98C2.8 9.6 2.24 10.46 2.03 11.25C1.84 12 1.95 12.82 2.32 13.5zM12 8.2C10.99 8.2 9.89 8.41 9.15 9.15C8.41 9.89 8.2 10.99 8.2 12C8.2 13.01 8.41 14.11 9.15 14.85C9.89 15.59 10.99 15.8 12 15.8C13.01 15.8 14.11 15.59 14.85 14.85C15.59 14.11 15.8 13.01 15.8 12C15.8 10.99 15.59 9.89 14.85 9.15C14.11 8.41 13.01 8.2 12 8.2z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M9.4 12a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const hiddenIcon: IconDrawing = {
  name: "hidden",
  paths: [
    {
      d: "M4.27 7.56C3.71 8.23 3.21 8.93 2.77 9.68C2.35 10.4 1.94 11.14 1.94 12C1.94 13.1 2.63 14.15 3.2 15.02C4.31 16.72 5.8 18.2 7.66 19.06C10.26 20.27 13.3 20.24 15.95 19.24L4.27 7.56zM19.73 16.44C20.29 15.77 20.79 15.07 21.23 14.32C21.65 13.6 22.06 12.86 22.06 12C22.07 10.9 21.37 9.85 20.8 8.98C19.69 7.28 18.2 5.8 16.34 4.94C13.74 3.73 10.7 3.76 8.05 4.76L19.73 16.44z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M3.5 3.5l17 17",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const chevronUpIcon: IconDrawing = {
  name: "chevron-up",
  style:
    "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
  paths: [{ d: "M5 15.5l7-7 7 7", "stroke-width": "2.25" }],
};
export const chevronDownIcon: IconDrawing = {
  name: "chevron-down",
  style:
    "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
  paths: [{ d: "M5 8.5l7 7 7-7", "stroke-width": "2.25" }],
};
export const chevronLeftIcon: IconDrawing = {
  name: "chevron-left",
  style:
    "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
  paths: [{ d: "M15.5 5l-7 7 7 7", "stroke-width": "2.25" }],
};
export const chevronRightIcon: IconDrawing = {
  name: "chevron-right",
  style:
    "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
  paths: [{ d: "M8.5 5l7 7-7 7", "stroke-width": "2.25" }],
};
export const chevronsLeftIcon: IconDrawing = {
  name: "chevrons-left",
  paths: [
    { d: "M19 5.5L12.5 12l6.5 6.5", "stroke-width": "2.25" },
    {
      d: "M11.5 5.5L5 12l6.5 6.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    },
  ],
};
export const chevronsRightIcon: IconDrawing = {
  name: "chevrons-right",
  paths: [
    { d: "M5 5.5l6.5 6.5L5 18.5", "stroke-width": "2.25" },
    {
      d: "M12.5 5.5L19 12l-6.5 6.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    },
  ],
};
export const chevronsUpDownIcon: IconDrawing = {
  name: "chevrons-up-down",
  style:
    "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
  paths: [{ d: "M7 9l5-5 5 5M7 15l5 5 5-5", "stroke-width": "2.25" }],
};
export const arrowUpIcon: IconDrawing = {
  name: "arrow-up",
  style:
    "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
  paths: [{ d: "M12 20V4M5 11l7-7 7 7", "stroke-width": "2.25" }],
};
export const arrowDownIcon: IconDrawing = {
  name: "arrow-down",
  style:
    "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
  paths: [{ d: "M12 4v16M5 13l7 7 7-7", "stroke-width": "2.25" }],
};
export const arrowLeftIcon: IconDrawing = {
  name: "arrow-left",
  style:
    "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
  paths: [{ d: "M20 12H4M11 5l-7 7 7 7", "stroke-width": "2.25" }],
};
export const arrowRightIcon: IconDrawing = {
  name: "arrow-right",
  style:
    "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
  paths: [{ d: "M4 12h16M13 5l7 7-7 7", "stroke-width": "2.25" }],
};
export const arrowUpRightIcon: IconDrawing = {
  name: "arrow-up-right",
  style:
    "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*1.5px),calc(var(--culmen-icon-play,0)*-1.5px))",
  paths: [{ d: "M6 18L18 6M8.5 6H18v9.5", "stroke-width": "2.25" }],
};
export const caretDownIcon: IconDrawing = {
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
};
export const caretRightIcon: IconDrawing = {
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
};
export const cornerDownLeftIcon: IconDrawing = {
  name: "corner-down-left",
  style:
    "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
  paths: [{ d: "M20 4.25v6a4.5 4.5 0 0 1-4.5 4.5H4M9 9.75l-5 5 5 5", "stroke-width": "2.25" }],
};
export const homeIcon: IconDrawing = {
  name: "home",
  paths: [
    {
      d: "M3.78 8.54C3.35 8.95 2.98 9.37 2.73 9.91C2.48 10.45 2.41 11.01 2.38 11.6L2.38 17.5C2.39 17.92 2.43 18.31 2.54 18.71C2.89 19.87 3.8 20.86 4.92 21.32C5.43 21.54 5.95 21.6 6.5 21.63L17.5 21.63C18.05 21.6 18.57 21.54 19.08 21.32C20.2 20.86 21.11 19.87 21.46 18.71C21.57 18.31 21.61 17.92 21.63 17.5L21.63 11.6C21.59 11.01 21.52 10.45 21.27 9.91C21.02 9.37 20.65 8.95 20.23 8.54L14.58 3.55C13.81 2.94 13.03 2.39 12 2.39C10.97 2.39 10.19 2.94 9.42 3.54L3.78 8.54zM14.5 14.08L9.5 14.08C8.23 14.08 7.17 15.13 7.18 16.4C7.18 17.67 8.23 18.72 9.5 18.73L14.5 18.73C15.77 18.72 16.83 17.67 16.83 16.4C16.83 15.13 15.77 14.08 14.5 14.08z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M9.5 16.4h5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const infoIcon: IconDrawing = {
  name: "info",
  paths: [
    {
      d: "M4.84 4.84C3.67 6.01 2.77 7.43 2.29 9.03C1.63 11.24 1.73 13.75 2.62 15.89C3.13 17.12 3.9 18.22 4.84 19.16C6.01 20.33 7.43 21.23 9.03 21.71C11.24 22.37 13.75 22.27 15.89 21.38C17.12 20.87 18.22 20.1 19.16 19.16C20.1 18.22 20.87 17.12 21.38 15.89C22.27 13.75 22.37 11.24 21.71 9.03C21.23 7.43 20.33 6.01 19.16 4.84C18.22 3.9 17.12 3.13 15.89 2.62C13.75 1.73 11.24 1.63 9.03 2.29C7.43 2.77 6.01 3.67 4.84 4.84zM13.55 9.67C14.04 10.12 14.32 10.73 14.33 11.4L14.33 16.5C14.32 17.77 13.27 18.83 12 18.83C10.73 18.83 9.68 17.77 9.68 16.5L9.68 11.4C9.68 10.78 9.92 10.21 10.35 9.76C9.72 9.25 9.48 8.51 9.5 7.7C9.52 7.03 9.63 6.32 10.13 5.83C10.61 5.34 11.33 5.2 12 5.2C12.67 5.2 13.39 5.34 13.88 5.83C14.22 6.17 14.39 6.64 14.46 7.11C14.6 8.1 14.33 9.03 13.55 9.67z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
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
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
    },
  ],
};
export const successIcon: IconDrawing = {
  name: "success",
  paths: [
    {
      d: "M4.84 4.84C3.67 6.01 2.77 7.43 2.29 9.03C1.63 11.24 1.73 13.75 2.62 15.89C3.13 17.12 3.9 18.22 4.84 19.16C6.01 20.33 7.43 21.23 9.03 21.71C11.24 22.37 13.75 22.27 15.89 21.38C17.12 20.87 18.22 20.1 19.16 19.16C20.1 18.22 20.87 17.12 21.38 15.89C22.27 13.75 22.37 11.24 21.71 9.03C21.23 7.43 20.33 6.01 19.16 4.84C18.22 3.9 17.12 3.13 15.89 2.62C13.75 1.73 11.24 1.63 9.03 2.29C7.43 2.77 6.01 3.67 4.84 4.84zM10.7 11.91L9.54 10.76C8.64 9.87 7.16 9.86 6.26 10.76C5.36 11.66 5.37 13.14 6.26 14.04L9.16 16.94C10.1 17.88 11.65 17.83 12.54 16.84L17.94 10.74C18.74 9.83 18.71 8.42 17.84 7.56C16.9 6.61 15.35 6.68 14.46 7.66L10.7 11.91z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M7.9 12.4l2.9 2.9 5.4-6.1",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const warningIcon: IconDrawing = {
  name: "warning",
  paths: [
    {
      d: "M8.63 4.74L2.4 15.68C2.16 16.15 1.96 16.6 1.88 17.13C1.67 18.61 2.52 20.25 3.81 20.99C4.42 21.34 5.07 21.44 5.76 21.48L18.24 21.48C18.93 21.44 19.58 21.34 20.19 20.99C21.48 20.25 22.33 18.61 22.12 17.13C22.04 16.6 21.84 16.15 21.6 15.68L15.37 4.74C15.08 4.29 14.8 3.88 14.38 3.54C13.19 2.6 11.33 2.51 10.03 3.26C9.41 3.63 9.01 4.15 8.63 4.74zM14.33 9.4L14.33 13.3C14.32 13.9 14.09 14.47 13.68 14.91C14.34 15.54 14.54 16.38 14.41 17.27C14.35 17.74 14.18 18.2 13.84 18.54C13.36 19.02 12.65 19.15 12 19.15C11.35 19.15 10.64 19.02 10.16 18.54C9.82 18.2 9.65 17.74 9.59 17.27C9.46 16.39 9.66 15.56 10.31 14.93C10.24 14.76 10.08 14.63 9.99 14.47C9.78 14.11 9.68 13.71 9.68 13.3L9.68 9.4C9.68 8.13 10.73 7.08 12 7.08C13.27 7.08 14.32 8.13 14.33 9.4z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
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
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
    },
  ],
};
export const errorIcon: IconDrawing = {
  name: "error",
  paths: [
    {
      d: "M6.75 2.51L2.51 6.75C2 7.31 1.76 7.89 1.73 8.65L1.73 15.35C1.76 16.1 2 16.69 2.51 17.25L6.75 21.49C7.31 22 7.89 22.24 8.65 22.28L15.35 22.28C16.1 22.24 16.69 22 17.25 21.49L21.49 17.25C22 16.69 22.24 16.11 22.28 15.35L22.28 8.65C22.24 7.9 22 7.31 21.49 6.75L17.25 2.51C16.69 2 16.11 1.76 15.35 1.73L8.65 1.73C7.89 1.76 7.31 2 6.75 2.51zM14.33 7.5L14.33 12.7C14.32 13.32 14.08 13.89 13.65 14.34C14.19 14.78 14.43 15.36 14.49 16.05C14.57 17.1 14.13 18.1 13.18 18.61C12.27 19.1 10.87 19.02 10.13 18.27C9.78 17.93 9.61 17.46 9.54 16.99C9.4 16 9.67 15.07 10.45 14.43C9.96 13.98 9.68 13.37 9.68 12.7L9.68 7.5C9.68 6.23 10.73 5.18 12 5.18C13.27 5.18 14.32 6.23 14.33 7.5z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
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
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
    },
  ],
};
export const helpIcon: IconDrawing = {
  name: "help",
  paths: [
    {
      d: "M4.84 4.84C3.67 6.01 2.77 7.43 2.29 9.03C1.63 11.24 1.73 13.75 2.62 15.89C3.13 17.12 3.9 18.22 4.84 19.16C6.01 20.33 7.43 21.23 9.03 21.71C11.24 22.37 13.75 22.27 15.89 21.38C17.12 20.87 18.22 20.1 19.16 19.16C20.1 18.22 20.87 17.12 21.38 15.89C22.27 13.75 22.37 11.24 21.71 9.03C21.23 7.43 20.33 6.01 19.16 4.84C18.22 3.9 17.12 3.13 15.89 2.62C13.75 1.73 11.24 1.63 9.03 2.29C7.43 2.77 6.01 3.67 4.84 4.84zM10.31 11.6C9.64 12.71 9.34 14.22 10.22 15.29C9.69 15.93 9.52 16.64 9.64 17.46C9.7 17.92 9.87 18.37 10.2 18.7C10.67 19.17 11.36 19.3 12 19.3C12.64 19.3 13.33 19.17 13.8 18.7C14.13 18.37 14.3 17.92 14.36 17.46C14.48 16.64 14.31 15.93 13.78 15.29C14.07 14.93 14.25 14.52 14.31 14.06C15.43 13.39 16.5 12.62 16.97 11.35C17.41 10.2 17.23 8.94 16.83 7.8C16.43 6.67 15.77 5.59 14.71 4.97C13.36 4.18 11.64 4.28 10.2 4.74C9.38 5 8.6 5.44 8.03 6.11C7.47 6.78 7.16 7.62 7.04 8.48C6.98 8.93 6.93 9.48 7.02 9.95C7.16 10.67 7.64 11.29 8.3 11.6C8.94 11.9 9.66 11.88 10.31 11.6zM11.44 10.4C11.64 10.26 11.83 10.12 12.04 10C12.16 9.93 12.29 9.88 12.39 9.78C12.56 9.59 12.48 9.25 12.27 9.12C12.06 9 11.72 9.1 11.65 9.34C11.61 9.47 11.63 9.61 11.61 9.73C11.59 9.97 11.53 10.19 11.44 10.4z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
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
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
    },
  ],
};
export const helpCenterIcon: IconDrawing = {
  name: "help-center",
  paths: [
    {
      d: "M4.84 4.84C3.67 6.01 2.77 7.43 2.29 9.03C1.63 11.24 1.73 13.75 2.62 15.89C3.13 17.12 3.9 18.22 4.84 19.16C6.01 20.33 7.43 21.23 9.03 21.71C11.24 22.37 13.75 22.27 15.89 21.38C17.12 20.87 18.22 20.1 19.16 19.16C20.1 18.22 20.87 17.12 21.38 15.89C22.27 13.75 22.37 11.24 21.71 9.03C21.23 7.43 20.33 6.01 19.16 4.84C18.22 3.9 17.12 3.13 15.89 2.62C13.75 1.73 11.24 1.63 9.03 2.29C7.43 2.77 6.01 3.67 4.84 4.84zM8.02 6.9L6.02 4.9C5.71 4.61 5.21 4.59 4.9 4.9C4.59 5.21 4.61 5.71 4.9 6.02L6.9 8.02C7.21 8.31 7.71 8.33 8.02 8.02C8.33 7.71 8.31 7.21 8.02 6.9zM17.1 8.02L19.1 6.02C19.39 5.71 19.41 5.21 19.1 4.9C18.79 4.59 18.29 4.61 17.98 4.9L15.98 6.9C15.69 7.21 15.67 7.71 15.98 8.02C16.29 8.33 16.79 8.31 17.1 8.02zM7.5 12C7.5 14.46 9.54 16.5 12 16.5C14.46 16.5 16.5 14.46 16.5 12C16.5 9.54 14.46 7.5 12 7.5C9.54 7.5 7.5 9.54 7.5 12zM6.9 15.98L4.9 17.98C4.61 18.29 4.59 18.79 4.9 19.1C5.21 19.41 5.71 19.39 6.02 19.1L8.02 17.1C8.31 16.79 8.33 16.29 8.02 15.98C7.71 15.67 7.21 15.69 6.9 15.98zM15.98 17.1L17.98 19.1C18.29 19.39 18.79 19.41 19.1 19.1C19.41 18.79 19.39 18.29 19.1 17.98L17.1 15.98C16.79 15.69 16.29 15.67 15.98 15.98C15.67 16.29 15.69 16.79 15.98 17.1z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M8.7 12a3.3 3.3 0 1 0 6.6 0 3.3 3.3 0 1 0-6.6 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const loadingIcon: IconDrawing = {
  name: "loading",
  style: "transform-origin:12px 12px;transform:rotate(calc(var(--culmen-icon-play,0)*45deg))",
  paths: [
    {
      d: "M12 3A9 9 0 1 1 3 12",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
    },
  ],
};
export const pendingIcon: IconDrawing = {
  name: "pending",
  paths: [
    {
      d: "M8.09 20.38A9.25 9.25 0 0 1 6.18 19.19M3.99 16.63A9.25 9.25 0 0 1 3.11 14.55M2.79 11.19A9.25 9.25 0 0 1 3.25 8.99M4.91 6.05A9.25 9.25 0 0 1 6.56 4.52",
      "stroke-width": "2.25",
    },
    {
      d: "M12 2.75A9.25 9.25 0 0 1 12 21.25M12 7.5v4.75l3 1.9",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const blockedIcon: IconDrawing = {
  name: "blocked",
  paths: [
    {
      d: "M4.84 4.84C3.67 6.01 2.77 7.43 2.29 9.03C1.63 11.24 1.73 13.75 2.62 15.89C3.13 17.12 3.9 18.22 4.84 19.16C6.01 20.33 7.43 21.23 9.03 21.71C11.24 22.37 13.75 22.27 15.89 21.38C17.12 20.87 18.22 20.1 19.16 19.16C20.1 18.22 20.87 17.12 21.38 15.89C22.27 13.75 22.37 11.24 21.71 9.03C21.23 7.43 20.33 6.01 19.16 4.84C18.22 3.9 17.12 3.13 15.89 2.62C13.75 1.73 11.24 1.63 9.03 2.29C7.43 2.77 6.01 3.67 4.84 4.84zM17.64 14.36L9.64 6.36C8.74 5.47 7.26 5.45 6.36 6.36C5.45 7.26 5.47 8.74 6.36 9.64L14.36 17.64C15.26 18.53 16.74 18.55 17.64 17.64C18.55 16.74 18.53 15.26 17.64 14.36z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M8 8l8 8",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const circleIcon: IconDrawing = {
  name: "circle",
  style:
    "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
  paths: [
    {
      d: "M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
  ],
};
export const circleDashedIcon: IconDrawing = {
  name: "circle-dashed",
  style: "transform-origin:12px 12px;transform:rotate(calc(var(--culmen-icon-play,0)*45deg))",
  paths: [
    {
      d: "M10.55 2.86A9.25 9.25 0 0 1 13.45 2.86M17.44 4.52A9.25 9.25 0 0 1 19.48 6.56M21.14 10.55A9.25 9.25 0 0 1 21.14 13.45M19.48 17.44A9.25 9.25 0 0 1 17.44 19.48M13.45 21.14A9.25 9.25 0 0 1 10.55 21.14M6.56 19.48A9.25 9.25 0 0 1 4.52 17.44M2.86 13.45A9.25 9.25 0 0 1 2.86 10.55M4.52 6.56A9.25 9.25 0 0 1 6.56 4.52",
      "stroke-width": "2.25",
    },
  ],
};
export const circleDotIcon: IconDrawing = {
  name: "circle-dot",
  paths: [
    {
      d: "M4.84 4.84C3.67 6.01 2.77 7.43 2.29 9.03C1.63 11.24 1.73 13.75 2.62 15.89C3.13 17.12 3.9 18.22 4.84 19.16C6.01 20.33 7.43 21.23 9.03 21.71C11.24 22.37 13.75 22.27 15.89 21.38C17.12 20.87 18.22 20.1 19.16 19.16C20.1 18.22 20.87 17.12 21.38 15.89C22.27 13.75 22.37 11.24 21.71 9.03C21.23 7.43 20.33 6.01 19.16 4.84C18.22 3.9 17.12 3.13 15.89 2.62C13.75 1.73 11.24 1.63 9.03 2.29C7.43 2.77 6.01 3.67 4.84 4.84zM9.03 9.03C7.4 10.66 7.4 13.34 9.03 14.97C10.66 16.6 13.34 16.6 14.97 14.97C16.6 13.34 16.6 10.66 14.97 9.03C13.34 7.4 10.66 7.4 9.03 9.03z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const squareIcon: IconDrawing = {
  name: "square",
  style:
    "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
  paths: [
    {
      d: "M7.5 3.25h9a4.25 4.25 0 0 1 4.25 4.25v9a4.25 4.25 0 0 1-4.25 4.25h-9a4.25 4.25 0 0 1-4.25-4.25v-9a4.25 4.25 0 0 1 4.25-4.25z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
  ],
};
export const checkboxIcon: IconDrawing = {
  name: "checkbox",
  paths: [
    {
      d: "M16.5 2.38L7.5 2.38C6.82 2.41 6.17 2.49 5.53 2.75C4.15 3.32 3.01 4.56 2.59 6C2.44 6.49 2.4 6.98 2.38 7.5L2.38 16.5C2.4 17.02 2.44 17.51 2.59 18C3.01 19.44 4.15 20.68 5.53 21.25C6.17 21.51 6.82 21.59 7.5 21.63L16.5 21.63C17.18 21.59 17.83 21.51 18.47 21.25C19.85 20.68 20.99 19.44 21.41 18C21.56 17.51 21.6 17.02 21.63 16.5L21.63 7.5C21.59 6.82 21.51 6.17 21.25 5.53C20.68 4.15 19.44 3.01 18 2.59C17.51 2.44 17.02 2.4 16.5 2.38zM10.7 11.91L9.54 10.76C8.64 9.87 7.16 9.86 6.26 10.76C5.36 11.66 5.37 13.14 6.26 14.04L9.16 16.94C10.1 17.88 11.65 17.83 12.54 16.84L17.94 10.74C18.74 9.83 18.71 8.42 17.84 7.56C16.9 6.61 15.35 6.68 14.46 7.66L10.7 11.91z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M7.9 12.4l2.9 2.9 5.4-6.1",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const listIcon: IconDrawing = {
  name: "list",
  paths: [
    { d: "M9.25 5.5h11.5M9.25 12h11.5M9.25 18.5h11.5", "stroke-width": "2.25" },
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
};
export const gridIcon: IconDrawing = {
  name: "grid",
  paths: [
    {
      d: "M5.45 3.25h2.6a2.2 2.2 0 0 1 2.2 2.2v2.6a2.2 2.2 0 0 1-2.2 2.2h-2.6a2.2 2.2 0 0 1-2.2-2.2v-2.6a2.2 2.2 0 0 1 2.2-2.2z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M5.45 13.75h2.6a2.2 2.2 0 0 1 2.2 2.2v2.6a2.2 2.2 0 0 1-2.2 2.2h-2.6a2.2 2.2 0 0 1-2.2-2.2v-2.6a2.2 2.2 0 0 1 2.2-2.2z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M15.95 13.75h2.6a2.2 2.2 0 0 1 2.2 2.2v2.6a2.2 2.2 0 0 1-2.2 2.2h-2.6a2.2 2.2 0 0 1-2.2-2.2v-2.6a2.2 2.2 0 0 1 2.2-2.2z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M15.95 3.25h2.6a2.2 2.2 0 0 1 2.2 2.2v2.6a2.2 2.2 0 0 1-2.2 2.2h-2.6a2.2 2.2 0 0 1-2.2-2.2v-2.6a2.2 2.2 0 0 1 2.2-2.2z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:17.25px 6.75px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const sidebarIcon: IconDrawing = {
  name: "sidebar",
  paths: [
    {
      d: "M17.25 2.88L6.75 2.88C6.26 2.9 5.79 2.93 5.32 3.08C3.95 3.48 2.78 4.56 2.23 5.88C1.98 6.49 1.9 7.1 1.88 7.75L1.88 16.25C1.9 16.9 1.98 17.51 2.23 18.12C2.78 19.44 3.95 20.52 5.32 20.92C5.79 21.07 6.26 21.1 6.75 21.13L17.25 21.13C17.9 21.1 18.51 21.02 19.12 20.77C20.44 20.22 21.52 19.05 21.92 17.68C22.07 17.21 22.1 16.74 22.13 16.25L22.13 7.75C22.1 7.26 22.07 6.79 21.92 6.32C21.52 4.95 20.44 3.78 19.12 3.23C18.51 2.98 17.9 2.9 17.25 2.88zM10.45 8.15L10.45 15.85C10.4 16.9 9.85 17.85 8.85 18.26C8.4 18.45 7.93 18.45 7.45 18.45C7 18.45 6.57 18.43 6.15 18.26C5.15 17.85 4.6 16.9 4.55 15.85L4.55 8.15C4.6 7.44 4.67 6.73 5.2 6.2C5.74 5.66 6.52 5.55 7.25 5.55C7.71 5.55 8.17 5.52 8.61 5.66C9.34 5.87 9.97 6.45 10.26 7.15C10.39 7.48 10.43 7.8 10.45 8.15z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M7.15 6.75h0.7a1.4 1.4 0 0 1 1.4 1.4v7.7a1.4 1.4 0 0 1-1.4 1.4h-0.7a1.4 1.4 0 0 1-1.4-1.4v-7.7a1.4 1.4 0 0 1 1.4-1.4z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    },
  ],
};
export const sidebarRightIcon: IconDrawing = {
  name: "sidebar-right",
  paths: [
    {
      d: "M17.25 2.88L6.75 2.88C6.26 2.9 5.79 2.93 5.32 3.08C3.95 3.48 2.78 4.56 2.23 5.88C1.98 6.49 1.9 7.1 1.88 7.75L1.88 16.25C1.9 16.9 1.98 17.51 2.23 18.12C2.78 19.44 3.95 20.52 5.32 20.92C5.79 21.07 6.26 21.1 6.75 21.13L17.25 21.13C17.9 21.1 18.51 21.02 19.12 20.77C20.44 20.22 21.52 19.05 21.92 17.68C22.07 17.21 22.1 16.74 22.13 16.25L22.13 7.75C22.1 7.26 22.07 6.79 21.92 6.32C21.52 4.95 20.44 3.78 19.12 3.23C18.51 2.98 17.9 2.9 17.25 2.88zM16.15 5.55L16.85 5.55C17.56 5.6 18.27 5.67 18.8 6.2C19.33 6.73 19.4 7.44 19.45 8.15L19.45 15.85C19.4 16.9 18.85 17.85 17.85 18.26C17.52 18.39 17.2 18.43 16.85 18.45L16.15 18.45C15.8 18.43 15.48 18.39 15.15 18.26C14.15 17.85 13.6 16.9 13.55 15.85L13.55 8.15C13.6 7.44 13.67 6.73 14.2 6.2C14.73 5.67 15.44 5.6 16.15 5.55z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M16.15 6.75h0.7a1.4 1.4 0 0 1 1.4 1.4v7.7a1.4 1.4 0 0 1-1.4 1.4h-0.7a1.4 1.4 0 0 1-1.4-1.4v-7.7a1.4 1.4 0 0 1 1.4-1.4z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    },
  ],
};
export const columnsIcon: IconDrawing = {
  name: "columns",
  paths: [
    {
      d: "M5.85 3.5h1.8a2.6 2.6 0 0 1 2.6 2.6v11.8a2.6 2.6 0 0 1-2.6 2.6h-1.8a2.6 2.6 0 0 1-2.6-2.6v-11.8a2.6 2.6 0 0 1 2.6-2.6z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M16.35 3.5h1.8a2.6 2.6 0 0 1 2.6 2.6v11.8a2.6 2.6 0 0 1-2.6 2.6h-1.8a2.6 2.6 0 0 1-2.6-2.6v-11.8a2.6 2.6 0 0 1 2.6-2.6z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    },
  ],
};
export const notificationIcon: IconDrawing = {
  name: "notification",
  style: "transform-origin:12px 3.25px;transform:rotate(calc(var(--culmen-icon-swing,0)*14deg))",
  paths: [
    {
      d: "M19.13 9.73C19.18 10.99 19.32 12.22 19.77 13.41C19.93 13.83 20.12 14.24 20.35 14.63C20.61 15.07 20.95 15.46 21.06 15.97C21.23 16.76 20.8 17.69 20.11 18.11C19.78 18.3 19.43 18.35 19.05 18.38L4.95 18.38C4.66 18.36 4.4 18.34 4.13 18.22C3.52 17.97 3.1 17.38 2.95 16.76C2.84 16.32 2.91 15.86 3.13 15.46C3.28 15.17 3.49 14.91 3.65 14.62C4.01 14.01 4.28 13.34 4.48 12.65C4.69 11.9 4.8 11.12 4.85 10.34C4.87 9.94 4.87 9.2 4.91 8.78C4.97 8.09 5.13 7.41 5.4 6.76C6.19 4.84 7.91 3.26 9.91 2.67C11.48 2.2 13.16 2.3 14.69 2.88C14.42 3.18 14.18 3.48 13.99 3.84C13.44 4.91 13.4 6.25 13.86 7.36C14.33 8.49 15.34 9.43 16.52 9.78C17.37 10.03 18.28 10 19.13 9.73z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    { d: "M10 20.75h4", "stroke-width": "2.25" },
    {
      d: "M14.75 5.75a3 3 0 1 0 6 0 3 3 0 1 0-6 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
    },
  ],
};
export const notificationOffIcon: IconDrawing = {
  name: "notification-off",
  paths: [
    {
      d: "M4.83 8.12C4.72 8.83 4.74 9.54 4.7 10.27C4.65 11.06 4.54 11.86 4.33 12.63C4.13 13.32 3.86 14 3.5 14.62C3.24 15.07 2.9 15.46 2.79 15.97C2.62 16.77 3.05 17.69 3.74 18.11C4.07 18.3 4.42 18.35 4.8 18.38L15.09 18.38L4.83 8.12zM20.84 17.55C21.21 17.01 21.37 16.34 21.13 15.71C20.99 15.31 20.7 14.98 20.49 14.61C20.13 13.99 19.86 13.32 19.67 12.62C19.46 11.86 19.35 11.06 19.3 10.27C19.28 9.84 19.28 9.1 19.24 8.66C19.18 7.96 19.01 7.26 18.74 6.61C18.02 4.86 16.54 3.38 14.79 2.66C13.31 2.04 11.58 1.96 10.03 2.38C8.95 2.67 8.06 3.23 7.21 3.92L20.84 17.55z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    { d: "M10 20.9h4", "stroke-width": "2.25" },
    {
      d: "M3.5 3.5l17 17",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const commandIcon: IconDrawing = {
  name: "command",
  style:
    "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
  paths: [
    {
      d: "M9 6.1A2.95 2.95 0 1 0 6.05 9h11.9A2.95 2.95 0 1 0 15 6.05v11.9A2.95 2.95 0 1 0 17.95 15H6.05A2.95 2.95 0 1 0 9 17.95z",
      "stroke-width": "2.25",
    },
  ],
};
export const swapIcon: IconDrawing = {
  name: "swap",
  paths: [
    { d: "M4 7.75h15.75M16 4l3.75 3.75L16 11.5", "stroke-width": "2.25" },
    {
      d: "M20 16.25H4.25M8 12.5l-3.75 3.75L8 20",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    },
  ],
};
export const importIcon: IconDrawing = {
  name: "import",
  paths: [
    {
      d: "M3.63 6.25L3.63 11.68L6.66 11.68C5.93 10.69 6.05 9.3 6.98 8.49C7.9 7.7 9.28 7.77 10.14 8.61L13.89 12.36C14.79 13.27 14.79 14.73 13.89 15.64L10.14 19.39C9.23 20.28 7.77 20.29 6.86 19.39C6.03 18.58 5.96 17.24 6.66 16.33L3.63 16.33L3.63 17.75C3.64 18.17 3.68 18.56 3.79 18.96C4.14 20.12 5.05 21.11 6.17 21.57C6.68 21.79 7.2 21.85 7.75 21.88L16.25 21.88C16.8 21.85 17.32 21.79 17.83 21.57C18.95 21.11 19.86 20.12 20.21 18.96C20.32 18.56 20.36 18.17 20.38 17.75L20.38 9.65C20.35 9.13 20.29 8.64 20.09 8.16C19.89 7.68 19.59 7.29 19.24 6.91L15.59 3.26C15.21 2.91 14.82 2.61 14.34 2.41C13.86 2.21 13.37 2.15 12.85 2.13L7.75 2.13C7.2 2.15 6.68 2.21 6.17 2.43C5.05 2.89 4.14 3.88 3.79 5.04C3.68 5.44 3.64 5.83 3.63 6.25z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M2.75 14h9.25M8.5 10.25L12.25 14 8.5 17.75",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    },
  ],
};
export const exportIcon: IconDrawing = {
  name: "export",
  paths: [
    {
      d: "M3.63 6.25L3.63 17.75C3.64 18.17 3.68 18.56 3.79 18.96C4.14 20.12 5.05 21.11 6.17 21.57C6.68 21.79 7.2 21.85 7.75 21.88L16.25 21.88C16.8 21.85 17.32 21.79 17.83 21.57C18.87 21.15 19.73 20.25 20.12 19.2C20.25 18.87 20.31 18.53 20.35 18.18L19.14 19.39C18.23 20.28 16.77 20.29 15.86 19.39C15.03 18.58 14.96 17.24 15.66 16.33L11.75 16.33C10.48 16.32 9.43 15.27 9.43 14C9.43 12.73 10.48 11.68 11.75 11.68L15.66 11.68C14.93 10.71 15.05 9.31 15.96 8.51C16.87 7.7 18.28 7.75 19.14 8.61L20.38 9.84C20.38 9.26 20.31 8.7 20.09 8.16C19.89 7.68 19.59 7.29 19.24 6.91L15.59 3.26C15.21 2.91 14.82 2.61 14.34 2.41C13.86 2.21 13.37 2.15 12.85 2.13L7.75 2.13C7.2 2.15 6.68 2.21 6.17 2.43C5.05 2.89 4.14 3.88 3.79 5.04C3.68 5.44 3.64 5.83 3.63 6.25z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M11.75 14h9.25M17.5 10.25L21.25 14l-3.75 3.75",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    },
  ],
};
export const editIcon: IconDrawing = {
  name: "edit",
  paths: [
    { d: "M13.75 20.75h7", "stroke-width": "2.25" },
    {
      d: "M14.6 4.1a2.6 2.6 0 0 1 3.7 0l0.95 0.95a2.6 2.6 0 0 1 0 3.7L9.2 18.8a3 3 0 0 1-1.35 0.78l-3.4 0.82a1.1 1.1 0 0 1-1.33-1.33l0.82-3.4a3 3 0 0 1 0.78-1.35z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    },
  ],
};
export const deleteIcon: IconDrawing = {
  name: "delete",
  paths: [
    {
      d: "M5.11 8.57C4.73 8.72 4.5 9.07 4.53 9.48L5.28 18.17C5.43 19.17 5.62 20.13 6.4 20.84C7.17 21.56 8.15 21.66 9.15 21.73L14.85 21.73C15.85 21.66 16.83 21.56 17.6 20.84C18.38 20.13 18.57 19.17 18.72 18.18L19.47 9.48C19.5 9.08 19.27 8.73 18.91 8.58L5.11 8.57zM10.79 17L10.79 13C10.78 12.57 10.44 12.21 10 12.21C9.56 12.21 9.22 12.57 9.21 13L9.21 17C9.22 17.43 9.56 17.79 10 17.79C10.44 17.79 10.78 17.43 10.79 17zM14.79 17L14.79 13C14.78 12.57 14.44 12.21 14 12.21C13.56 12.21 13.22 12.57 13.21 13L13.21 17C13.22 17.43 13.56 17.79 14 17.79C14.44 17.79 14.78 17.43 14.79 17z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M3.75 6.25h16.5M8.6 6.25l0.35-1.5a2 2 0 0 1 1.95-1.5h2.2a2 2 0 0 1 1.95 1.5l0.35 1.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:3.75px 6.25px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-0.4px))rotate(calc(var(--culmen-icon-play,0)*-13deg))",
    },
  ],
};
export const copyIcon: IconDrawing = {
  name: "copy",
  paths: [
    {
      d: "M11.75 2.38L6.25 2.38C5.19 2.45 4.14 2.55 3.34 3.34C2.55 4.14 2.45 5.19 2.38 6.25L2.38 11.75C2.45 12.81 2.55 13.86 3.34 14.66C4.14 15.45 5.19 15.55 6.25 15.63L8.3 15.63L8.3 12.5C8.32 12.08 8.35 11.68 8.47 11.27C8.82 10.09 9.76 9.08 10.89 8.61C11.41 8.39 11.94 8.33 12.5 8.3L15.63 8.3L15.63 6.25C15.55 5.19 15.45 4.14 14.66 3.34C13.86 2.55 12.81 2.45 11.75 2.38z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M12.5 9.5h5.25a3 3 0 0 1 3 3v5.25a3 3 0 0 1-3 3h-5.25a3 3 0 0 1-3-3v-5.25a3 3 0 0 1 3-3z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:15px 15px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const copiedIcon: IconDrawing = {
  name: "copied",
  paths: [
    {
      d: "M17.75 8.63L12.5 8.63C11.44 8.7 10.39 8.8 9.59 9.59C8.8 10.39 8.7 11.44 8.63 12.5L8.63 17.75C8.7 18.81 8.8 19.86 9.59 20.66C10.39 21.45 11.44 21.55 12.5 21.63L17.75 21.63C18.81 21.55 19.86 21.45 20.66 20.66C21.45 19.86 21.55 18.81 21.63 17.75L21.63 12.5C21.55 11.44 21.45 10.39 20.66 9.59C19.86 8.8 18.81 8.7 17.75 8.63zM14.49 13.7C13.62 12.83 12.21 12.72 11.26 13.56C10.27 14.44 10.23 16.01 11.16 16.94L12.96 18.74C13.9 19.68 15.46 19.62 16.35 18.63L19.25 15.33C20.08 14.38 19.99 12.89 19.03 12.05C18.08 11.21 16.6 11.32 15.75 12.27L14.49 13.7z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M6 14.75a2.75 2.75 0 0 1-2.75-2.75V6A2.75 2.75 0 0 1 6 3.25h6A2.75 2.75 0 0 1 14.75 6",
      "stroke-width": "2.25",
    },
    {
      d: "M12.8 15.3l1.8 1.8 2.9-3.3",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const cutIcon: IconDrawing = {
  name: "cut",
  paths: [
    {
      d: "M9.76 7.48L12.66 9.79L10.85 11.23L8.59 9.43C7.83 9.93 6.92 10.16 6 10.13C4.95 10.09 3.87 9.94 3.09 9.16C2.33 8.4 2.13 7.28 2.13 6.25C2.13 5.44 2.25 4.59 2.67 3.89C3.19 3.02 4.11 2.58 5.09 2.44C5.77 2.34 6.48 2.34 7.14 2.53C8.22 2.86 9.16 3.72 9.59 4.76C9.95 5.62 9.93 6.58 9.76 7.48zM7.36 14.02C6.15 13.75 4.72 13.77 3.64 14.42C2.48 15.12 2.13 16.48 2.13 17.75C2.13 18.56 2.25 19.41 2.67 20.11C3.37 21.28 4.72 21.62 6 21.63C7.01 21.63 8.09 21.43 8.85 20.71C9.38 20.21 9.66 19.53 9.79 18.83C9.84 18.54 9.84 18.26 9.87 17.97C9.19 18.51 8.37 18.73 7.53 18.44C7.44 18.66 7.35 18.85 7.17 19.01C6.58 19.54 5.34 19.53 4.78 18.97C4.21 18.4 4.21 17.11 4.78 16.54C5.1 16.2 5.54 16.16 5.98 16.13C6.01 15.6 6.21 15.1 6.56 14.71C6.79 14.45 7.09 14.24 7.36 14.02zM14.58 14.21L16.38 12.77L21.2 16.62C21.68 17.01 21.76 17.72 21.38 18.2C20.99 18.69 20.28 18.76 19.8 18.38L14.58 14.21zM7.53 6.93C7.37 7.08 7.27 7.27 7.21 7.48C6.59 8.01 5.38 8.06 4.78 7.47C4.26 6.95 4.24 5.87 4.6 5.26C4.9 4.77 5.47 4.63 6 4.63C6.43 4.63 6.9 4.71 7.22 5.03C7.69 5.5 7.71 6.31 7.53 6.93z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M8.3 16.25L20.5 6.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:6px 17.75px;transform:rotate(calc(var(--culmen-icon-play,0)*-14deg))",
    },
  ],
};
export const pasteIcon: IconDrawing = {
  name: "paste",
  paths: [
    {
      d: "M7.09 3.46L7.05 4.1L7.05 4.9C7.1 5.69 7.18 6.48 7.78 7.08C8.37 7.67 9.16 7.75 9.95 7.8L14.05 7.8C14.34 7.79 14.62 7.76 14.9 7.68C15.71 7.44 16.41 6.8 16.74 6.01C16.89 5.65 16.93 5.29 16.95 4.9L16.95 4.1L16.91 3.46C18.4 3.8 19.69 4.78 20.29 6.22C20.52 6.8 20.6 7.38 20.63 8L20.63 17.25C20.6 17.72 20.57 18.16 20.43 18.61C20.05 19.9 19.02 21.02 17.78 21.54C17.2 21.77 16.62 21.85 16 21.88L8 21.88C7.38 21.85 6.8 21.77 6.22 21.54C4.98 21.02 3.95 19.9 3.57 18.61C3.43 18.16 3.4 17.72 3.38 17.25L3.38 8C3.4 7.38 3.48 6.8 3.71 6.22C4.31 4.78 5.6 3.8 7.09 3.46z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M9.95 2.4h4.1a1.7 1.7 0 0 1 1.7 1.7v0.8a1.7 1.7 0 0 1-1.7 1.7h-4.1a1.7 1.7 0 0 1-1.7-1.7v-0.8a1.7 1.7 0 0 1 1.7-1.7z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
    },
  ],
};
export const saveIcon: IconDrawing = {
  name: "save",
  paths: [
    {
      d: "M14.9 2.38L7 2.38C6.53 2.4 6.09 2.43 5.64 2.57C4.35 2.95 3.23 3.98 2.71 5.22C2.48 5.8 2.4 6.38 2.38 7L2.38 17C2.4 17.47 2.43 17.91 2.57 18.36C2.95 19.65 3.98 20.77 5.22 21.29C5.8 21.52 6.38 21.6 7 21.63L17 21.63C17.62 21.6 18.2 21.52 18.78 21.29C20.02 20.77 21.05 19.65 21.43 18.36C21.57 17.91 21.6 17.47 21.63 17L21.63 9.1C21.6 8.48 21.52 7.9 21.29 7.32C21.05 6.75 20.68 6.29 20.27 5.83L18.17 3.73C17.71 3.32 17.25 2.95 16.68 2.72C16.1 2.48 15.52 2.4 14.9 2.38zM8 6.46L13 6.46C13.43 6.47 13.79 6.81 13.79 7.25C13.79 7.69 13.43 8.03 13 8.04L8 8.04C7.57 8.03 7.21 7.69 7.21 7.25C7.21 6.81 7.57 6.47 8 6.46zM8.4 14.6C8.43 13.63 8.58 12.62 9.3 11.9C9.8 11.4 10.47 11.15 11.16 11.06C12.14 10.92 13.15 11.02 13.99 11.59C15.4 12.55 15.99 14.39 15.34 15.98C14.68 17.57 12.95 18.45 11.28 18.13C9.66 17.82 8.34 16.27 8.4 14.6z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M9.6 14.6a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 1 0-4.8 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 14.6px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const downloadIcon: IconDrawing = {
  name: "download",
  paths: [
    {
      d: "M3.75 15.75v1.5a3.25 3.25 0 0 0 3.25 3.25h10a3.25 3.25 0 0 0 3.25-3.25v-1.5",
      "stroke-width": "2.25",
    },
    {
      d: "M12 3.25v11M7.6 9.95l4.4 4.4 4.4-4.4",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
    },
  ],
};
export const uploadIcon: IconDrawing = {
  name: "upload",
  paths: [
    {
      d: "M3.75 15.75v1.5a3.25 3.25 0 0 0 3.25 3.25h10a3.25 3.25 0 0 0 3.25-3.25v-1.5",
      "stroke-width": "2.25",
    },
    {
      d: "M12 14.35V3.35M7.6 7.75L12 3.35l4.4 4.4",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
    },
  ],
};
export const attachIcon: IconDrawing = {
  name: "attach",
  style: "transform-origin:16.5px 4px;transform:rotate(calc(var(--culmen-icon-swing,0)*14deg))",
  paths: [
    {
      d: "M19.9 11.2l-7.9 7.9a5 5 0 0 1-7.07-7.07l8.1-8.1a3.35 3.35 0 0 1 4.74 4.74l-8 8a1.7 1.7 0 0 1-2.4-2.4l7.1-7.1",
      "stroke-width": "2.25",
    },
  ],
};
export const printIcon: IconDrawing = {
  name: "print",
  paths: [
    {
      d: "M9.25 3.25h5.5a2.25 2.25 0 0 1 2.25 2.25v2.75h-10v-2.75a2.25 2.25 0 0 1 2.25-2.25z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M18.25 7.38L5.75 7.38C5.23 7.4 4.74 7.46 4.26 7.66C3.22 8.09 2.36 9.03 2.03 10.11C1.92 10.49 1.89 10.86 1.88 11.25L1.88 14.25C1.95 15.31 2.05 16.36 2.84 17.16C3.76 18.08 5.08 18.13 6.3 18.13L6.3 15.5C6.35 14.69 6.43 13.89 7.04 13.29C7.64 12.68 8.44 12.6 9.25 12.55L14.75 12.55C15.56 12.6 16.36 12.68 16.96 13.29C17.57 13.89 17.65 14.69 17.7 15.5L17.7 18.13C18.92 18.13 20.24 18.08 21.16 17.16C21.95 16.36 22.05 15.31 22.13 14.25L22.13 11.25C22.05 10.19 21.95 9.14 21.16 8.34C20.36 7.55 19.31 7.45 18.25 7.38z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M9.25 13.75h5.5a1.75 1.75 0 0 1 1.75 1.75v3.5a1.75 1.75 0 0 1-1.75 1.75h-5.5a1.75 1.75 0 0 1-1.75-1.75v-3.5a1.75 1.75 0 0 1 1.75-1.75z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
    },
  ],
};
export const archiveIcon: IconDrawing = {
  name: "archive",
  paths: [
    {
      d: "M4.75 3.5h14.5a2 2 0 0 1 2 2v1.25a2 2 0 0 1-2 2h-14.5a2 2 0 0 1-2-2v-1.25a2 2 0 0 1 2-2z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M19.5 7.88L4.5 7.88C4.02 7.88 3.63 8.27 3.63 8.75L3.63 17C3.65 17.58 3.72 18.14 3.95 18.68C4.43 19.86 5.49 20.83 6.72 21.19C7.14 21.32 7.56 21.36 8 21.38L16 21.38C16.58 21.35 17.14 21.28 17.68 21.05C18.86 20.57 19.83 19.51 20.19 18.28C20.32 17.86 20.36 17.44 20.38 17L20.38 8.75C20.37 8.27 19.98 7.88 19.5 7.88zM14.25 10.93L9.75 10.93C8.48 10.93 7.43 11.98 7.43 13.25C7.43 14.52 8.48 15.57 9.75 15.58L14.25 15.58C15.52 15.57 16.58 14.52 16.58 13.25C16.58 11.98 15.52 10.93 14.25 10.93z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M9.75 13.25h4.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const folderIcon: IconDrawing = {
  name: "folder",
  paths: [
    {
      d: "M1.88 7.5L1.88 16.5C1.89 16.92 1.93 17.31 2.04 17.71C2.39 18.87 3.3 19.86 4.42 20.32C4.93 20.54 5.45 20.6 6 20.63L18 20.63C18.55 20.6 19.07 20.54 19.58 20.32C20.7 19.86 21.61 18.87 21.96 17.71C22.07 17.31 22.11 16.92 22.13 16.5L22.13 10.5C22.1 9.95 22.04 9.43 21.82 8.92C21.36 7.8 20.37 6.89 19.21 6.54C18.81 6.43 18.42 6.39 18 6.38L14.3 6.38C13.67 6.35 13.2 6.15 12.75 5.71L11.74 4.6C11.35 4.22 10.95 3.9 10.45 3.68C9.95 3.46 9.44 3.4 8.9 3.38L6 3.38C5.58 3.39 5.19 3.43 4.79 3.54C3.63 3.89 2.64 4.8 2.18 5.92C1.96 6.43 1.9 6.95 1.88 7.5zM11.5 13.18L7 13.18C5.73 13.18 4.68 14.23 4.68 15.5C4.68 16.77 5.73 17.82 7 17.83L11.5 17.83C12.77 17.82 13.83 16.77 13.83 15.5C13.83 14.23 12.77 13.18 11.5 13.18z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M7 15.5h4.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const folderOpenIcon: IconDrawing = {
  name: "folder-open",
  paths: [
    {
      d: "M3.58 20.05C2.97 19.66 2.45 19.24 2.1 18.6C1.74 17.93 1.66 17.23 1.63 16.49L1.63 7.25C1.64 6.83 1.68 6.44 1.79 6.04C2.14 4.88 3.05 3.89 4.17 3.43C4.68 3.21 5.2 3.15 5.75 3.13L8.85 3.13C9.43 3.15 9.97 3.22 10.5 3.45C11.04 3.68 11.46 4.03 11.87 4.43L12.88 5.54C13.28 5.93 13.7 6.1 14.25 6.13L16.75 6.13C17.3 6.15 17.82 6.21 18.33 6.43C19.44 6.88 20.35 7.87 20.7 9.01C20.82 9.4 20.85 9.79 20.87 10.2C20.55 10.1 20.22 10.06 19.88 10.05L18.62 10.05C18.56 9.58 18.48 9.13 18.1 8.79C17.72 8.45 17.24 8.41 16.75 8.38L14.25 8.37C13.68 8.35 13.13 8.28 12.6 8.05C12.06 7.81 11.63 7.46 11.22 7.06L10.23 5.97C9.83 5.58 9.41 5.4 8.85 5.38L5.75 5.38C4.69 5.42 3.92 6.19 3.88 7.25L3.87 15.43L3.19 17C3.05 17.36 2.94 17.71 2.92 18.1C2.88 18.81 3.15 19.49 3.58 20.05z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M6.53 12.33A1.8 1.8 0 0 1 8.18 11.25L19.88 11.25A1.8 1.8 0 0 1 21.54 13.75L19.36 18.9A1.8 1.8 0 0 1 17.71 20L5.94 20A1.8 1.8 0 0 1 4.29 17.48z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
    },
  ],
};
export const folderAddIcon: IconDrawing = {
  name: "folder-add",
  paths: [
    {
      d: "M1.88 7.5L1.88 16.5C1.89 16.92 1.93 17.31 2.04 17.71C2.39 18.87 3.3 19.86 4.42 20.32C4.93 20.54 5.45 20.6 6 20.63L15.68 20.63L15.68 19.93L14.9 19.93C13.63 19.92 12.58 18.87 12.58 17.6C12.58 16.33 13.63 15.28 14.9 15.28L15.68 15.28L15.68 14.5C15.68 13.23 16.73 12.18 18 12.18C19.27 12.18 20.32 13.23 20.33 14.5L20.33 15.28L21.1 15.28C21.46 15.29 21.79 15.36 22.13 15.51L22.13 10.5C22.1 9.95 22.04 9.43 21.82 8.92C21.36 7.8 20.37 6.89 19.21 6.54C18.81 6.43 18.42 6.39 18 6.38L14.3 6.38C13.67 6.35 13.2 6.15 12.75 5.71L11.74 4.6C11.35 4.22 10.95 3.9 10.45 3.68C9.95 3.46 9.44 3.4 8.9 3.38L6 3.38C5.58 3.39 5.19 3.43 4.79 3.54C3.63 3.89 2.64 4.8 2.18 5.92C1.96 6.43 1.9 6.95 1.88 7.5z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M18 14.5v6.2M14.9 17.6h6.2",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:18px 17.6px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const fileIcon: IconDrawing = {
  name: "file",
  style:
    "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
  paths: [
    {
      d: "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
  ],
};
export const documentIcon: IconDrawing = {
  name: "document",
  paths: [
    {
      d: "M3.63 6.25L3.63 17.75C3.64 18.17 3.68 18.56 3.79 18.96C4.14 20.12 5.05 21.11 6.17 21.57C6.68 21.79 7.2 21.85 7.75 21.88L16.25 21.88C16.8 21.85 17.32 21.79 17.83 21.57C18.95 21.11 19.86 20.12 20.21 18.96C20.32 18.56 20.36 18.17 20.38 17.75L20.38 9.65C20.35 9.13 20.29 8.64 20.09 8.16C19.89 7.68 19.59 7.29 19.24 6.91L15.59 3.26C15.21 2.91 14.82 2.61 14.34 2.41C13.86 2.21 13.37 2.15 12.85 2.13L7.75 2.13C7.2 2.15 6.68 2.21 6.17 2.43C5.05 2.89 4.14 3.88 3.79 5.04C3.68 5.44 3.64 5.83 3.63 6.25zM15.5 9.68L8.5 9.68C7.48 9.68 6.55 10.37 6.27 11.35C5.97 12.36 6.42 13.46 7.31 14C6.42 14.54 5.97 15.64 6.27 16.65C6.55 17.63 7.48 18.32 8.5 18.33L12.5 18.33C13.44 18.32 14.31 17.74 14.66 16.86C15.01 15.99 14.78 14.98 14.11 14.33L15.5 14.33C16.77 14.32 17.83 13.27 17.83 12C17.83 10.73 16.77 9.68 15.5 9.68z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M8.5 12h7M8.5 16h4",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const fileCodeIcon: IconDrawing = {
  name: "file-code",
  paths: [
    {
      d: "M3.63 6.25L3.63 17.75C3.64 18.17 3.68 18.56 3.79 18.96C4.14 20.12 5.05 21.11 6.17 21.57C6.68 21.79 7.2 21.85 7.75 21.88L16.25 21.88C16.8 21.85 17.32 21.79 17.83 21.57C18.95 21.11 19.86 20.12 20.21 18.96C20.32 18.56 20.36 18.17 20.38 17.75L20.38 9.65C20.35 9.13 20.29 8.64 20.09 8.16C19.89 7.68 19.59 7.29 19.24 6.91L15.59 3.26C15.21 2.91 14.82 2.61 14.34 2.41C13.86 2.21 13.37 2.15 12.85 2.13L7.75 2.13C7.2 2.15 6.68 2.21 6.17 2.43C5.05 2.89 4.14 3.88 3.79 5.04C3.68 5.44 3.64 5.83 3.63 6.25zM12 17.48C11.1 18.5 9.52 18.52 8.57 17.56L6.32 15.21C5.47 14.31 5.47 12.89 6.32 11.99L8.57 9.64C9.51 8.67 11.1 8.71 12 9.72C12.9 8.71 14.49 8.67 15.43 9.64L17.68 11.99C18.53 12.89 18.53 14.31 17.68 15.21L15.43 17.56C14.48 18.52 12.9 18.5 12 17.48zM11.22 13.6L11.93 12.86L12 12.78L12.07 12.86L12.78 13.6L12.07 14.34L12 14.42L11.93 14.34L11.22 13.6z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M10.25 11.25L8 13.6l2.25 2.35M13.75 11.25L16 13.6l-2.25 2.35",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const fileZipIcon: IconDrawing = {
  name: "file-zip",
  paths: [
    {
      d: "M3.63 6.25L3.63 17.75C3.64 18.17 3.68 18.56 3.79 18.96C4.14 20.12 5.05 21.11 6.17 21.57C6.68 21.79 7.2 21.85 7.75 21.88L16.25 21.88C16.8 21.85 17.32 21.79 17.83 21.57C18.95 21.11 19.86 20.12 20.21 18.96C20.32 18.56 20.36 18.17 20.38 17.75L20.38 9.65C20.35 9.13 20.29 8.64 20.09 8.16C19.89 7.68 19.59 7.29 19.24 6.91L15.59 3.26C15.21 2.91 14.82 2.61 14.34 2.41C13.86 2.21 13.37 2.15 12.85 2.13L7.75 2.13C7.2 2.15 6.68 2.21 6.17 2.43C5.05 2.89 4.14 3.88 3.79 5.04C3.68 5.44 3.64 5.83 3.63 6.25zM14.33 8.75L14.33 7.75C14.32 6.48 13.27 5.43 12 5.43C10.73 5.43 9.68 6.48 9.68 7.75L9.68 8.75C9.68 9.3 9.87 9.82 10.22 10.25C9.87 10.68 9.68 11.2 9.68 11.75L9.68 12.75C9.68 13.3 9.87 13.82 10.22 14.25C9.87 14.68 9.68 15.2 9.68 15.75L9.68 17C9.68 18.27 10.73 19.33 12 19.33C13.27 19.33 14.32 18.27 14.33 17L14.33 15.75C14.32 15.2 14.13 14.68 13.78 14.25C14.13 13.82 14.32 13.3 14.33 12.75L14.33 11.75C14.32 11.2 14.13 10.68 13.78 10.25C14.13 9.82 14.32 9.3 14.33 8.75z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M12 7.75v1M12 11.75v1M12 15.75v1.25",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const boldIcon: IconDrawing = {
  name: "bold",
  style:
    "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
  paths: [
    {
      d: "M7 4.25h5.75a3.8 3.8 0 0 1 0 7.6H7zM7 11.85h6.75a3.95 3.95 0 0 1 0 7.9H7z",
      "stroke-width": "2.25",
    },
  ],
};
export const italicIcon: IconDrawing = {
  name: "italic",
  style:
    "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
  paths: [{ d: "M10.25 4.25h7M6.75 19.75h7M13.9 4.25l-3.8 15.5", "stroke-width": "2.25" }],
};
export const underlineIcon: IconDrawing = {
  name: "underline",
  paths: [
    { d: "M7 3.5v6.75a5 5 0 0 0 10 0V3.5", "stroke-width": "2.25" },
    {
      d: "M5.5 20h13",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const strikethroughIcon: IconDrawing = {
  name: "strikethrough",
  paths: [
    {
      d: "M16.7 7.2c-0.7-1.9-2.4-2.95-4.7-2.95-2.75 0-4.75 1.35-4.75 3.6M7 16.4c0.6 2.1 2.45 3.35 5 3.35 2.95 0 5-1.5 5-3.8",
      "stroke-width": "2.25",
    },
    {
      d: "M3.5 12h17",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const headingIcon: IconDrawing = {
  name: "heading",
  style:
    "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
  paths: [{ d: "M6 4.25v15.5M18 4.25v15.5M6 12h12", "stroke-width": "2.25" }],
};
export const typographyIcon: IconDrawing = {
  name: "typography",
  paths: [
    {
      d: "M3.73 19.02L10.98 3.77C11.41 2.93 12.6 2.93 13.02 3.77L20.27 19.02C20.52 19.57 20.29 20.25 19.73 20.52C19.17 20.78 18.5 20.53 18.23 19.98L15.62 14.49C15.58 13.86 15.31 13.29 14.85 12.87L12 6.87L9.15 12.87C8.69 13.29 8.42 13.86 8.38 14.49L5.77 19.98C5.51 20.51 4.87 20.77 4.32 20.54C3.72 20.29 3.48 19.6 3.73 19.02z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M10.7 14.6h2.6",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const textSizeIcon: IconDrawing = {
  name: "text-size",
  paths: [
    { d: "M3 7V4.75h11.5V7M8.75 4.75v14.75M6.75 19.5h4", "stroke-width": "2.25" },
    {
      d: "M14.25 12.25h6.75M17.6 12.25v7.25",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:17.6px 19.5px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const alignLeftIcon: IconDrawing = {
  name: "align-left",
  paths: [
    { d: "M3.5 4.5h17M3.5 14.5h17", "stroke-width": "2.25" },
    {
      d: "M3.5 9.5h9.5M3.5 19.5h9.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    },
  ],
};
export const alignCenterIcon: IconDrawing = {
  name: "align-center",
  paths: [
    { d: "M3.5 4.5h17M3.5 14.5h17", "stroke-width": "2.25" },
    {
      d: "M7.25 9.5h9.5M7.25 19.5h9.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const alignRightIcon: IconDrawing = {
  name: "align-right",
  paths: [
    { d: "M3.5 4.5h17M3.5 14.5h17", "stroke-width": "2.25" },
    {
      d: "M11 9.5h9.5M11 19.5h9.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const alignJustifiedIcon: IconDrawing = {
  name: "align-justified",
  paths: [
    { d: "M3.5 4.5h17M3.5 14.5h17", "stroke-width": "2.25" },
    {
      d: "M3.5 9.5h17M3.5 19.5h17",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const indentIncreaseIcon: IconDrawing = {
  name: "indent-increase",
  paths: [
    { d: "M3.5 5h17M12 12h8.5M3.5 19h17", "stroke-width": "2.25" },
    {
      d: "M3.75 9l3 3-3 3",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    },
  ],
};
export const indentDecreaseIcon: IconDrawing = {
  name: "indent-decrease",
  paths: [
    { d: "M3.5 5h17M12 12h8.5M3.5 19h17", "stroke-width": "2.25" },
    {
      d: "M6.75 9l-3 3 3 3",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    },
  ],
};
export const listNumbersIcon: IconDrawing = {
  name: "list-numbers",
  paths: [
    { d: "M11.5 7h9M11.5 17h9", "stroke-width": "2.25" },
    {
      d: "M3.75 5.3L5.5 4v6M3.6 15.5a1.6 1.6 0 1 1 2.75 1.15L3.6 20h3.2",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const quoteIcon: IconDrawing = {
  name: "quote",
  paths: [
    {
      d: "M3 8a2.25 2.25 0 0 1 2.25-2.25H7.75A2.25 2.25 0 0 1 10 8v4.25a6 6 0 0 1-4.7 5.85 0.8 0.8 0 0 1-0.95-0.8V13.5H4.5A1.5 1.5 0 0 1 3 12z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M14 8a2.25 2.25 0 0 1 2.25-2.25H18.75A2.25 2.25 0 0 1 21 8v4.25a6 6 0 0 1-4.7 5.85 0.8 0.8 0 0 1-0.95-0.8V13.5H15.5A1.5 1.5 0 0 1 14 12z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:17.5px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const notesIcon: IconDrawing = {
  name: "notes",
  paths: [
    {
      d: "M17 2.38L7 2.38C6.53 2.4 6.09 2.43 5.64 2.57C4.35 2.95 3.23 3.98 2.71 5.22C2.48 5.8 2.4 6.38 2.38 7L2.38 17C2.4 17.47 2.43 17.91 2.57 18.36C2.95 19.65 3.98 20.77 5.22 21.29C5.8 21.52 6.38 21.6 7 21.63L14.11 21.62C14.91 21.58 15.53 21.32 16.12 20.77L20.76 16.13C21.31 15.53 21.58 14.91 21.63 14.1L21.63 7C21.6 6.38 21.52 5.8 21.29 5.22C20.77 3.98 19.65 2.95 18.36 2.57C17.91 2.43 17.47 2.4 17 2.38zM16 6.18L8 6.18C6.93 6.18 5.98 6.92 5.74 7.96C5.48 9.04 6.05 10.17 7.06 10.63C6.05 11.08 5.48 12.21 5.74 13.29C5.99 14.33 6.93 15.07 8 15.08L11.75 15.08C12.75 15.07 13.66 14.41 13.97 13.45C14.28 12.48 13.89 11.4 13.05 10.83L16 10.83C17.27 10.82 18.33 9.77 18.33 8.5C18.33 7.23 17.27 6.18 16 6.18z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M8 8.5h8M8 12.75h3.75",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const bookIcon: IconDrawing = {
  name: "book",
  paths: [
    {
      d: "M12 6.2c-1.9-1.5-4.6-2.2-8-2.2a1.25 1.25 0 0 0-1.25 1.25v11.5A1.25 1.25 0 0 0 4 18c3.4 0 6.1 0.7 8 2.2z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M11.13 6.2L11.13 20.2C11.14 20.79 11.71 21.22 12.28 21.03C12.61 20.92 12.99 20.55 13.22 20.42C13.46 20.27 13.71 20.13 13.96 20.01C14.51 19.74 15.09 19.54 15.68 19.38C16.7 19.1 17.76 18.96 18.81 18.91C19.35 18.88 20.06 18.95 20.62 18.79C21.54 18.51 22.08 17.67 22.13 16.75L22.13 5.25C22.08 4.33 21.54 3.49 20.62 3.21C20.02 3.03 19.21 3.13 18.66 3.16C17.84 3.21 17.02 3.3 16.21 3.46C14.82 3.73 13.46 4.2 12.25 4.95C11.79 5.25 11.13 5.57 11.13 6.2zM14.13 11.45C13.34 11.97 12.93 12.93 13.12 13.86C13.32 14.85 14.17 15.62 15.18 15.71C15.86 15.78 16.48 15.47 17.14 15.33C17.84 15.18 18.55 15.2 19.17 14.8C20.55 13.9 20.56 11.82 19.17 10.9C19.93 10.4 20.34 9.49 20.2 8.58C20.03 7.54 19.15 6.72 18.1 6.63C17.45 6.58 16.77 6.75 16.14 6.89C15.48 7.03 14.74 7.17 14.15 7.54C12.74 8.44 12.75 10.51 14.13 11.45z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M15.4 9.5c0.75-0.25 1.6-0.45 2.5-0.55M15.4 13.4c0.75-0.25 1.6-0.45 2.5-0.55",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const newsIcon: IconDrawing = {
  name: "news",
  paths: [
    {
      d: "M17.25 3.13L6.75 3.13C6.26 3.15 5.79 3.18 5.32 3.33C3.95 3.73 2.78 4.81 2.23 6.13C1.98 6.74 1.9 7.35 1.88 8L1.88 16C1.9 16.65 1.98 17.26 2.23 17.87C2.78 19.19 3.95 20.27 5.32 20.67C5.79 20.82 6.26 20.85 6.75 20.88L17.25 20.88C17.74 20.85 18.21 20.82 18.68 20.67C20.05 20.27 21.22 19.19 21.77 17.87C22.02 17.26 22.1 16.65 22.13 16L22.13 8C22.1 7.51 22.07 7.04 21.92 6.57C21.52 5.2 20.44 4.03 19.12 3.48C18.51 3.23 17.9 3.15 17.25 3.13zM9.3 6.15L7.4 6.15C6.72 6.2 6.04 6.26 5.53 6.78C5.01 7.29 4.95 7.97 4.9 8.65L4.9 10.15C4.95 11.16 5.48 12.07 6.44 12.47C6.75 12.6 7.07 12.64 7.4 12.65L9.3 12.65C9.63 12.64 9.95 12.6 10.26 12.47C11.22 12.07 11.75 11.16 11.8 10.15L11.8 8.65C11.79 8.32 11.75 8 11.62 7.69C11.22 6.73 10.31 6.2 9.3 6.15zM17.75 7.71L14 7.71C13.57 7.72 13.21 8.06 13.21 8.5C13.21 8.94 13.57 9.28 14 9.29L17.75 9.29C18.18 9.28 18.54 8.94 18.54 8.5C18.54 8.06 18.18 7.72 17.75 7.71zM17.75 11.21L14 11.21C13.57 11.22 13.21 11.56 13.21 12C13.21 12.44 13.57 12.78 14 12.79L17.75 12.79C18.18 12.78 18.54 12.44 18.54 12C18.54 11.56 18.18 11.22 17.75 11.21zM17.75 15.46L6.5 15.46C6.07 15.47 5.71 15.81 5.71 16.25C5.71 16.69 6.07 17.03 6.5 17.04L17.75 17.04C18.18 17.03 18.54 16.69 18.54 16.25C18.54 15.81 18.18 15.47 17.75 15.46z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M7.4 7.35h1.9a1.3 1.3 0 0 1 1.3 1.3v1.5a1.3 1.3 0 0 1-1.3 1.3h-1.9a1.3 1.3 0 0 1-1.3-1.3v-1.5a1.3 1.3 0 0 1 1.3-1.3z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:8.3px 9.4px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const clipboardListIcon: IconDrawing = {
  name: "clipboard-list",
  paths: [
    {
      d: "M16 2.63L8 2.63C7.38 2.65 6.8 2.73 6.22 2.96C4.98 3.48 3.95 4.6 3.57 5.89C3.43 6.34 3.4 6.78 3.38 7.25L3.38 17.25C3.4 17.72 3.43 18.16 3.57 18.61C3.95 19.9 4.98 21.02 6.22 21.54C6.8 21.77 7.38 21.85 8 21.88L16 21.88C16.47 21.85 16.91 21.82 17.36 21.68C18.65 21.3 19.77 20.27 20.29 19.03C20.52 18.45 20.6 17.87 20.63 17.25L20.63 7.25C20.6 6.63 20.52 6.05 20.29 5.47C19.77 4.23 18.65 3.2 17.36 2.82C16.91 2.68 16.47 2.65 16 2.63zM9.75 6.21L14.25 6.21C14.68 6.22 15.04 6.56 15.04 7C15.04 7.44 14.68 7.78 14.25 7.79L9.75 7.79C9.32 7.78 8.96 7.44 8.96 7C8.96 6.56 9.32 6.22 9.75 6.21zM8.25 9.43L15.75 9.43C17.02 9.43 18.08 10.48 18.08 11.75C18.08 13.02 17.02 14.07 15.75 14.08L13.55 14.08C14.39 14.65 14.78 15.73 14.47 16.7C14.16 17.66 13.25 18.32 12.25 18.33L8.25 18.33C7.18 18.32 6.24 17.58 5.99 16.54C5.73 15.46 6.3 14.33 7.31 13.88C6.3 13.42 5.73 12.29 5.99 11.21C6.24 10.17 7.18 9.43 8.25 9.43z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M8.25 11.75h7.5M8.25 16h4",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const cropIcon: IconDrawing = {
  name: "crop",
  paths: [
    {
      d: "M8.13 9.32L8.13 14C8.16 14.51 8.21 15.02 8.59 15.41C8.98 15.79 9.49 15.84 10 15.88L14.68 15.88L14.68 18.13L10 18.13C9.45 18.1 8.93 18.04 8.42 17.82C7.3 17.36 6.39 16.37 6.04 15.21C5.93 14.81 5.89 14.42 5.88 14L5.88 9.32L8.13 9.32zM19.33 15.88L19.33 18.13L21.25 18.13C21.86 18.12 22.38 17.62 22.38 17C22.38 16.38 21.86 15.88 21.25 15.88L19.33 15.88zM8.13 4.68L5.88 4.68L5.88 2.75C5.88 2.14 6.38 1.63 7 1.63C7.62 1.63 8.12 2.14 8.13 2.75L8.13 4.68z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M2.75 7H14a3 3 0 0 1 3 3v11.25",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const rotateIcon: IconDrawing = {
  name: "rotate",
  paths: [
    {
      d: "M5.8 11.75h3.65a2.8 2.8 0 0 1 2.8 2.8v3.65a2.8 2.8 0 0 1-2.8 2.8h-3.65a2.8 2.8 0 0 1-2.8-2.8v-3.65a2.8 2.8 0 0 1 2.8-2.8z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M9.5 4h2.75a6 6 0 0 1 6 6v3.75M15 10.75l3.25 3.25 3.25-3.25",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const paletteIcon: IconDrawing = {
  name: "palette",
  paths: [
    {
      d: "M15.6 15.13L17.8 15.13C18.39 15.1 18.95 15.03 19.51 14.79C20.69 14.29 21.66 13.19 21.99 11.94C22.18 11.22 22.15 10.44 22.08 9.71C21.92 8.23 21.36 6.83 20.43 5.67C18.64 3.4 15.88 2.13 13.03 1.91C11.36 1.79 9.67 1.97 8.11 2.62C5.68 3.62 3.62 5.68 2.62 8.11C1.61 10.54 1.61 13.46 2.62 15.89C3.62 18.32 5.68 20.38 8.11 21.38C9.02 21.76 9.99 21.99 10.97 22.08C11.53 22.13 12.14 22.16 12.7 22.07C14.18 21.82 15.26 20.61 15.28 19.1C15.28 18.68 15.18 18.26 15.02 17.87C14.83 17.38 14.48 16.95 14.32 16.44C14.19 15.99 14.35 15.48 14.79 15.27C15.05 15.15 15.32 15.14 15.6 15.13zM7.9 8.99C6.68 8.79 5.43 9.41 4.94 10.58C4.46 11.75 4.9 13.11 5.93 13.81C6.55 14.23 7.29 14.31 8.02 14.21C8.52 14.14 9.02 13.95 9.39 13.59C9.75 13.22 9.94 12.72 10.01 12.22C10.12 11.45 10.01 10.76 9.6 10.11C10.77 10.31 11.91 9.74 12.48 8.69C12.8 9.37 13.39 9.92 14.12 10.14C14.57 10.27 15.06 10.27 15.52 10.21C16.02 10.14 16.52 9.95 16.89 9.59C17.42 9.06 17.53 8.32 17.55 7.6C17.6 6.03 16.14 4.82 14.63 4.96C13.72 5.05 12.95 5.62 12.52 6.41C11.88 5.06 10.21 4.42 8.85 5.15C7.45 5.91 7.06 7.69 7.9 8.99z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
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
};
export const themeIcon: IconDrawing = {
  name: "theme",
  paths: [
    {
      d: "M5.45 3h9.6a2.2 2.2 0 0 1 2.2 2.2v1.35a2.2 2.2 0 0 1-2.2 2.2h-9.6a2.2 2.2 0 0 1-2.2-2.2v-1.35a2.2 2.2 0 0 1 2.2-2.2z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M17.25 5.9h1.25a2 2 0 0 1 2 2v1.25a2 2 0 0 1-2 2h-5.25a1.25 1.25 0 0 0-1.25 1.1",
      "stroke-width": "2.25",
    },
    {
      d: "M11.55 15.25h0.9a1.4 1.4 0 0 1 1.4 1.4v2.8a1.4 1.4 0 0 1-1.4 1.4h-0.9a1.4 1.4 0 0 1-1.4-1.4v-2.8a1.4 1.4 0 0 1 1.4-1.4z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
    },
  ],
};
export const contrastIcon: IconDrawing = {
  name: "contrast",
  paths: [
    {
      d: "M4.84 4.84C3.67 6.01 2.77 7.43 2.29 9.03C1.63 11.24 1.73 13.75 2.62 15.89C3.13 17.12 3.9 18.22 4.84 19.16C6.01 20.33 7.43 21.23 9.03 21.71C11.24 22.37 13.75 22.27 15.89 21.38C17.12 20.87 18.22 20.1 19.16 19.16C20.1 18.22 20.87 17.12 21.38 15.89C22.27 13.75 22.37 11.24 21.71 9.03C21.23 7.43 20.33 6.01 19.16 4.84C18.22 3.9 17.12 3.13 15.89 2.62C13.75 1.73 11.24 1.63 9.03 2.29C7.43 2.77 6.01 3.67 4.84 4.84zM11.2 6.31C11.21 6 11.25 5.72 11.37 5.44C11.74 4.6 12.66 4.09 13.56 4.21C14.03 4.28 14.53 4.45 14.96 4.62C16 5.03 16.94 5.67 17.71 6.48C19.14 7.98 19.93 9.93 19.93 12C19.93 14.07 19.14 16.02 17.71 17.52C16.78 18.5 15.62 19.21 14.32 19.6C13.46 19.86 12.62 19.92 11.9 19.27C11.43 18.84 11.23 18.31 11.2 17.69L11.2 6.31z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M12.4 6.3a0.9 0.9 0 0 1 1-0.9 6.75 6.75 0 0 1 0 13.2 0.9 0.9 0 0 1-1-0.9z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:14px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const templateIcon: IconDrawing = {
  name: "template",
  paths: [
    {
      d: "M5.65 3.25h12.7a2.4 2.4 0 0 1 2.4 2.4v1.2a2.4 2.4 0 0 1-2.4 2.4h-12.7a2.4 2.4 0 0 1-2.4-2.4v-1.2a2.4 2.4 0 0 1 2.4-2.4z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M5.45 12.75h2.6a2.2 2.2 0 0 1 2.2 2.2v3.6a2.2 2.2 0 0 1-2.2 2.2h-2.6a2.2 2.2 0 0 1-2.2-2.2v-3.6a2.2 2.2 0 0 1 2.2-2.2z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M15.95 12.75h2.6a2.2 2.2 0 0 1 2.2 2.2v3.6a2.2 2.2 0 0 1-2.2 2.2h-2.6a2.2 2.2 0 0 1-2.2-2.2v-3.6a2.2 2.2 0 0 1 2.2-2.2z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:17.25px 16.75px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const signatureIcon: IconDrawing = {
  name: "signature",
  paths: [
    { d: "M3 20.25h18", "stroke-width": "2.25" },
    {
      d: "M3.5 15c3.4-1.9 7-7.4 6.1-9.9-0.75-1.9-3.1 0.4-2.75 4.6 0.3 3.7 2.1 6.1 3.7 5.1 1.3-0.8 1.5-3.1 2.7-3.1s0.6 2.7 2.1 2.7c1.3 0 2-1 5.1-1",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const draftIcon: IconDrawing = {
  name: "draft",
  paths: [
    {
      d: "M3.63 6.25L3.63 17.75C3.64 18.17 3.68 18.56 3.79 18.96C4.14 20.12 5.05 21.11 6.17 21.57C6.68 21.79 7.2 21.85 7.75 21.88L16.25 21.88C16.8 21.85 17.32 21.79 17.83 21.57C18.95 21.11 19.86 20.12 20.21 18.96C20.32 18.56 20.36 18.17 20.38 17.75L20.38 9.65C20.35 9.13 20.29 8.64 20.09 8.16C19.89 7.68 19.59 7.29 19.24 6.91L15.59 3.26C15.21 2.91 14.82 2.61 14.34 2.41C13.86 2.21 13.37 2.15 12.85 2.13L7.75 2.13C7.2 2.15 6.68 2.21 6.17 2.43C5.05 2.89 4.14 3.88 3.79 5.04C3.68 5.44 3.64 5.83 3.63 6.25zM10.33 16.61C10.7 16.92 11.08 17.17 11.55 17.31C12.86 17.69 14.2 17.21 15.29 16.48C15.62 16.25 15.95 16 16.25 15.74C16.83 15.24 17.32 14.75 17.45 13.97C17.7 12.42 16.3 11.04 14.76 11.31C14.04 11.43 13.59 11.89 13.07 12.36C12.77 11.97 12.48 11.63 12.05 11.37C10.97 10.7 9.51 10.88 8.49 11.59C7.86 12.02 7.38 12.63 6.99 13.27C6.62 13.9 6.34 14.51 6.45 15.25C6.6 16.23 7.38 17.02 8.36 17.19C9.08 17.31 9.78 17.08 10.33 16.61z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M8.75 14.9c1-2 2.1-2 2.7-0.7s1.7 1.3 3.7-0.6",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const commentResolvedIcon: IconDrawing = {
  name: "comment-resolved",
  paths: [
    {
      d: "M3.67 16.96L3.24 19.67C3.2 19.99 3.2 20.29 3.32 20.59C3.55 21.15 4.15 21.6 4.76 21.67C5.09 21.7 5.37 21.61 5.67 21.49L9.18 19.85C11.38 20.35 13.72 20.3 15.86 19.55C17.35 19.03 18.71 18.16 19.81 17.03C20.64 16.18 21.31 15.16 21.7 14.03C22.37 12.08 22.26 9.82 21.37 7.97C20.57 6.3 19.15 4.94 17.56 4.02C15.87 3.05 13.94 2.63 12 2.63C10.06 2.63 8.13 3.05 6.44 4.02C4.85 4.94 3.44 6.29 2.64 7.95C2.11 9.04 1.92 10.18 1.88 11.37C1.83 12.64 1.99 13.87 2.49 15.04C2.8 15.75 3.21 16.35 3.67 16.96zM10.61 10.52L9.74 9.66C8.8 8.73 7.24 8.76 6.36 9.76C5.55 10.67 5.6 12.08 6.46 12.94L9.06 15.54C10 16.47 11.55 16.43 12.43 15.45L17.53 9.75C18.37 8.8 18.3 7.32 17.35 6.47C16.4 5.62 14.92 5.71 14.07 6.65L10.61 10.52z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M8.1 11.3l2.6 2.6 5.1-5.7",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const versionIcon: IconDrawing = {
  name: "version",
  paths: [
    {
      d: "M12.95 3.25h4.85a3.2 3.2 0 0 1 3.2 3.2v11.1a3.2 3.2 0 0 1-3.2 3.2h-4.85a3.2 3.2 0 0 1-3.2-3.2v-11.1a3.2 3.2 0 0 1 3.2-3.2z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M6.1 5.75v12.5M2.75 8.5v7",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    },
  ],
};
export const agentIcon: IconDrawing = {
  name: "agent",
  paths: [
    {
      d: "M15.75 6.38L8.25 6.38C7.5 6.41 6.79 6.5 6.09 6.79C4.57 7.41 3.33 8.77 2.86 10.35C2.69 10.9 2.65 11.43 2.63 12L2.63 15.75C2.66 16.5 2.75 17.21 3.04 17.91C3.66 19.43 5.02 20.67 6.6 21.14C7.15 21.31 7.68 21.35 8.25 21.38L15.75 21.38C16.32 21.35 16.85 21.31 17.4 21.14C18.98 20.67 20.34 19.43 20.96 17.91C21.25 17.21 21.34 16.5 21.38 15.75L21.38 12C21.35 11.43 21.31 10.9 21.14 10.35C20.67 8.77 19.43 7.41 17.91 6.79C17.21 6.5 16.5 6.41 15.75 6.38zM11.33 15L11.33 12.6C11.32 11.33 10.27 10.28 9 10.28C7.73 10.28 6.68 11.33 6.68 12.6L6.68 15C6.68 16.27 7.73 17.33 9 17.33C10.27 17.33 11.32 16.27 11.33 15zM17.33 15L17.33 12.6C17.32 11.33 16.27 10.28 15 10.28C13.73 10.28 12.68 11.33 12.68 12.6L12.68 15C12.68 16.27 13.73 17.33 15 17.33C16.27 17.33 17.32 16.27 17.33 15z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    { d: "M12 2.75v1.6", "stroke-width": "2.25" },
    {
      d: "M9 12.6v2.4M15 12.6v2.4",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 13.8px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0),calc(1 + var(--culmen-icon-play,0)*-0.85))",
    },
  ],
};
export const agentsIcon: IconDrawing = {
  name: "agents",
  paths: [
    {
      d: "M12.25 7.88L6.5 7.88C5.88 7.9 5.3 7.98 4.72 8.21C3.48 8.73 2.45 9.85 2.07 11.14C1.93 11.59 1.9 12.03 1.88 12.5L1.88 16.5C1.9 16.97 1.93 17.41 2.07 17.86C2.45 19.15 3.48 20.27 4.72 20.79C5.3 21.02 5.88 21.1 6.5 21.13L12.25 21.13C12.72 21.1 13.16 21.07 13.61 20.93C14.9 20.55 16.02 19.52 16.54 18.28C16.77 17.7 16.85 17.12 16.88 16.5L16.88 12.5C16.85 11.88 16.77 11.3 16.54 10.72C16.02 9.48 14.9 8.45 13.61 8.07C13.16 7.93 12.72 7.9 12.25 7.88zM9.38 16.44C8.92 17.45 7.79 18.02 6.71 17.76C5.67 17.52 4.93 16.57 4.93 15.5L4.93 13.5C4.93 12.43 5.67 11.48 6.71 11.24C7.79 10.98 8.92 11.55 9.38 12.56C9.83 11.55 10.96 10.98 12.04 11.24C13.08 11.48 13.82 12.43 13.83 13.5L13.83 15.5C13.82 16.57 13.08 17.52 12.04 17.76C10.96 18.02 9.83 17.45 9.38 16.44z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M9.4 5v0.75M13.25 3.75h4.25a3.75 3.75 0 0 1 3.75 3.75v6a3.75 3.75 0 0 1-2 3.3",
      "stroke-width": "2.25",
    },
    {
      d: "M7.25 13.5v2M11.5 13.5v2",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:9.4px 14.5px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0),calc(1 + var(--culmen-icon-play,0)*-0.85))",
    },
  ],
};
export const generateIcon: IconDrawing = {
  name: "generate",
  paths: [
    {
      d: "M9.6 5.9a1.2 1.2 0 0 1 2.3 0c0.9 3.7 2.3 5.1 6 6a1.2 1.2 0 0 1 0 2.3c-3.7 0.9-5.1 2.3-6 6a1.2 1.2 0 0 1-2.3 0c-0.9-3.7-2.3-5.1-6-6a1.2 1.2 0 0 1 0-2.3c3.7-0.9 5.1-2.3 6-6z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M18.6 2.75v4.6M16.3 5.05h4.6",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:18.6px 5.05px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const autoFixIcon: IconDrawing = {
  name: "auto-fix",
  paths: [
    { d: "M3.75 20.25L13 11", "stroke-width": "2.25" },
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
};
export const reasoningIcon: IconDrawing = {
  name: "reasoning",
  paths: [
    {
      d: "M7.75 15.75a4.75 4.75 0 0 1-1.1-9.35 5.75 5.75 0 0 1 10.9-0.2 4.85 4.85 0 0 1-1.05 9.55z",
      fill: "currentColor",
      "stroke-width": "1.75",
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
};
export const ideaIcon: IconDrawing = {
  name: "idea",
  paths: [
    {
      d: "M12 2.75a6.9 6.9 0 0 0-4 12.5c0.75 0.55 1.2 1.2 1.2 1.9h5.6c0-0.7 0.45-1.35 1.2-1.9a6.9 6.9 0 0 0-4-12.5z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M10 20.9h4",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const planIcon: IconDrawing = {
  name: "plan",
  paths: [
    {
      d: "M3.35 12.25a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 1 0 -3.8 0z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M3.35 19a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 1 0 -3.8 0z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    { d: "M11.25 5h9.5M11.25 12.25h9.5M11.25 19h6", "stroke-width": "2.25" },
    {
      d: "M3 5.2l1.7 1.7 3.2-3.8",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const runIcon: IconDrawing = {
  name: "run",
  paths: [
    {
      d: "M2.13 12C2.13 13.62 2.48 15.22 3.25 16.65C4.33 18.63 6.12 20.29 8.21 21.15C9.41 21.65 10.7 21.88 12 21.88C13.3 21.88 14.59 21.65 15.79 21.15C17.88 20.29 19.67 18.63 20.75 16.65C21.52 15.22 21.88 13.62 21.88 12C21.88 10.38 21.52 8.78 20.75 7.35C19.67 5.37 17.88 3.71 15.79 2.85C14.59 2.35 13.3 2.12 12 2.12C10.7 2.12 9.41 2.35 8.21 2.85C6.12 3.71 4.33 5.37 3.25 7.35C2.48 8.78 2.13 10.38 2.13 12zM8.8 8.9C8.82 8.52 8.87 8.18 9.06 7.85C9.43 7.23 10.19 6.81 10.91 6.83C11.29 6.84 11.61 6.98 11.94 7.17L16.84 10.26C17.13 10.47 17.38 10.68 17.56 11C17.93 11.67 17.88 12.6 17.42 13.21C17.26 13.43 17.06 13.58 16.84 13.73L11.94 16.84C11.61 17.02 11.29 17.16 10.9 17.17C10.19 17.19 9.43 16.77 9.06 16.15C8.87 15.82 8.82 15.47 8.8 15.1L8.8 8.9z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M10 8.9v6.2a0.85 0.85 0 0 0 1.3 0.72l4.9-3.1a0.85 0.85 0 0 0 0-1.44l-4.9-3.1a0.85 0.85 0 0 0-1.3 0.72z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12.5px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const approvalIcon: IconDrawing = {
  name: "approval",
  paths: [
    {
      d: "M13.39 2.37C12.5 1.92 11.5 1.92 10.61 2.37L5.04 4.85C4.33 5.23 3.72 5.67 3.39 6.44C3.2 6.88 3.12 7.37 3.12 7.85C3.14 8.65 3.14 9.46 3.21 10.26C3.39 12.36 3.9 14.45 4.91 16.31C5.85 18.04 7.19 19.49 8.81 20.6C9.66 21.17 10.86 21.99 12 21.99C13.13 21.99 14.33 21.17 15.18 20.6C17.99 18.69 19.77 15.78 20.47 12.47C20.84 10.7 20.84 9.67 20.88 7.85C20.89 7.22 20.74 6.57 20.4 6.04C20.04 5.48 19.53 5.16 18.96 4.85L13.39 2.37zM10.85 11.26L10.04 10.46C9.17 9.6 7.75 9.55 6.84 10.38C5.86 11.27 5.84 12.81 6.76 13.74L9.26 16.24C10.18 17.15 11.68 17.13 12.58 16.21L17.29 11.19C18.16 10.26 18.12 8.78 17.19 7.91C16.27 7.03 14.78 7.09 13.91 8.01L10.85 11.26z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M8.4 12.1l2.5 2.5 4.7-5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const rejectionIcon: IconDrawing = {
  name: "rejection",
  paths: [
    {
      d: "M13.39 2.37C12.5 1.92 11.5 1.92 10.61 2.37L5.04 4.85C4.33 5.23 3.72 5.67 3.39 6.44C3.2 6.88 3.12 7.37 3.12 7.85C3.14 8.65 3.14 9.46 3.21 10.26C3.39 12.36 3.9 14.45 4.91 16.31C5.85 18.04 7.19 19.49 8.81 20.6C9.66 21.17 10.86 21.99 12 21.99C13.13 21.99 14.33 21.17 15.18 20.6C17.99 18.69 19.77 15.78 20.47 12.47C20.84 10.7 20.84 9.67 20.88 7.85C20.89 7.22 20.74 6.57 20.4 6.04C20.04 5.48 19.53 5.16 18.96 4.85L13.39 2.37zM12 8.41L11.04 7.46C10.14 6.57 8.66 6.55 7.76 7.46C6.85 8.36 6.87 9.84 7.76 10.74L8.71 11.7L7.76 12.66C6.87 13.56 6.85 15.04 7.76 15.94C8.66 16.85 10.14 16.83 11.04 15.94L12 14.99L12.96 15.94C13.86 16.83 15.34 16.85 16.24 15.94C17.15 15.04 17.13 13.56 16.24 12.66L15.29 11.7L16.24 10.74C17.17 9.8 17.14 8.24 16.14 7.36C15.23 6.55 13.82 6.6 12.96 7.46L12 8.41z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M9.4 9.1l5.2 5.2M14.6 9.1l-5.2 5.2",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const checkpointIcon: IconDrawing = {
  name: "checkpoint",
  paths: [
    {
      d: "M6 2.75v3M6 18.25v3M20.75 17.5v-2A3.5 3.5 0 0 0 17.25 12H12.5M15.7 8.8L12.4 12l3.3 3.2",
      "stroke-width": "2.25",
    },
    {
      d: "M2.9 12a3.1 3.1 0 1 0 6.2 0 3.1 3.1 0 1 0-6.2 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:6px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const handoffIcon: IconDrawing = {
  name: "handoff",
  paths: [
    {
      d: "M2.5 16.25a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M16.55 12.75h2.4a2.3 2.3 0 0 1 2.3 2.3v2.4a2.3 2.3 0 0 1-2.3 2.3h-2.4a2.3 2.3 0 0 1-2.3-2.3v-2.4a2.3 2.3 0 0 1 2.3-2.3z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M5.75 8.9a6.4 6.4 0 0 1 11.6-1.6M18 3.4v4.35h-4.35",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    },
  ],
};
export const memoryIcon: IconDrawing = {
  name: "memory",
  paths: [
    {
      d: "M18.65 4.88L5.35 4.88C5 4.89 4.67 4.92 4.33 5.02C3.36 5.31 2.52 6.08 2.13 7.02C1.95 7.45 1.9 7.89 1.88 8.35L1.88 13.15C1.9 13.61 1.95 14.05 2.13 14.48C2.52 15.42 3.36 16.19 4.33 16.48C4.67 16.58 5 16.61 5.35 16.63L18.65 16.63C19.6 16.56 20.54 16.47 21.26 15.76C21.97 15.04 22.06 14.1 22.13 13.15L22.13 8.35C22.06 7.4 21.97 6.46 21.26 5.74C20.54 5.03 19.6 4.94 18.65 4.88zM7.5 7.8L9.7 7.8C11 7.86 11.94 8.8 12 10.1L12 11.4C11.94 12.7 11 13.64 9.7 13.7L7.5 13.7C6.2 13.64 5.26 12.7 5.2 11.4L5.2 10.1C5.26 8.8 6.2 7.86 7.5 7.8z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    { d: "M7 18.75v1.5M12 18.75v1.5M17 18.75v1.5", "stroke-width": "2.25" },
    {
      d: "M7.5 9h2.2a1.1 1.1 0 0 1 1.1 1.1v1.3a1.1 1.1 0 0 1-1.1 1.1h-2.2a1.1 1.1 0 0 1-1.1-1.1v-1.3a1.1 1.1 0 0 1 1.1-1.1z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    },
  ],
};
export const toolIcon: IconDrawing = {
  name: "tool",
  style: "transform-origin:12px 12px;transform:rotate(calc(var(--culmen-icon-play,0)*-14deg))",
  paths: [
    {
      d: "M14.4 3.35a5.7 5.7 0 0 1 2.2-0.2c0.75 0.05 1 0.9 0.5 1.4L15 6.7V9h2.3l2.15-2.1c0.5-0.5 1.35-0.25 1.4 0.5a5.7 5.7 0 0 1-7.5 5.9l-5.9 6.6a2.6 2.6 0 0 1-3.7-3.7l6.6-5.9a5.7 5.7 0 0 1 4.05-6.95z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
    },
  ],
};
export const replayIcon: IconDrawing = {
  name: "replay",
  paths: [
    { d: "M5 7.4A8.4 8.4 0 1 1 3.7 11.6M4.2 3.4v4.4h3.9", "stroke-width": "2.25" },
    {
      d: "M10.9 9.6v5a0.75 0.75 0 0 0 1.15 0.63l3.9-2.5a0.75 0.75 0 0 0 0-1.26l-3.9-2.5a0.75 0.75 0 0 0-1.15 0.63z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:13px 12.1px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const workflowIcon: IconDrawing = {
  name: "workflow",
  paths: [
    {
      d: "M4.85 9.1h1.55a2.1 2.1 0 0 1 2.1 2.1v1.6a2.1 2.1 0 0 1 -2.1 2.1h-1.55a2.1 2.1 0 0 1 -2.1 -2.1v-1.6a2.1 2.1 0 0 1 2.1 -2.1z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M8.5 12h3M12.4 6.1a0.9 0.9 0 0 0-0.9 0.9v10a0.9 0.9 0 0 0 0.9 0.9",
      "stroke-width": "2.25",
    },
    {
      d: "M17.6 3.25h1.7a2 2 0 0 1 2 2v1.7a2 2 0 0 1 -2 2h-1.7a2 2 0 0 1 -2 -2v-1.7a2 2 0 0 1 2 -2z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:18.4px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
    {
      d: "M17.6 15.05h1.7a2 2 0 0 1 2 2v1.7a2 2 0 0 1 -2 2h-1.7a2 2 0 0 1 -2 -2v-1.7a2 2 0 0 1 2 -2z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:18.4px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const triggerIcon: IconDrawing = {
  name: "trigger",
  paths: [
    {
      d: "M16.25 2.38L7.75 2.38C7.03 2.41 6.36 2.49 5.69 2.77C4.24 3.37 3.04 4.67 2.6 6.17C2.44 6.69 2.4 7.21 2.38 7.75L2.38 16.25C2.4 16.79 2.44 17.31 2.6 17.83C3.04 19.33 4.24 20.63 5.69 21.23C6.36 21.51 7.03 21.59 7.75 21.63L16.25 21.63C16.97 21.59 17.64 21.51 18.31 21.23C19.76 20.63 20.96 19.33 21.4 17.83C21.56 17.31 21.6 16.79 21.63 16.25L21.63 7.75C21.59 7.03 21.51 6.36 21.23 5.69C20.63 4.24 19.33 3.04 17.83 2.6C17.31 2.44 16.79 2.4 16.25 2.38zM13.98 8.78L13.93 9.74L14.71 9.74C15.07 9.76 15.4 9.81 15.72 10.01C16.3 10.37 16.69 11.12 16.63 11.81C16.61 12.17 16.45 12.51 16.24 12.8L13.46 16.47C13.2 16.8 12.87 17.08 12.46 17.19C11.71 17.4 10.75 17.04 10.32 16.39C10.08 16.04 10.04 15.64 10.02 15.22L10.07 14.26L9.29 14.26C8.93 14.24 8.6 14.19 8.28 13.99C7.7 13.63 7.31 12.88 7.37 12.19C7.39 11.83 7.55 11.49 7.76 11.2L10.54 7.53C10.8 7.2 11.13 6.92 11.54 6.81C12.28 6.61 13.25 6.96 13.68 7.6C13.92 7.94 13.99 8.37 13.98 8.78z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M12.78 8.72A0.72 0.72 0 0 0 11.5 8.25L8.72 11.92A0.72 0.72 0 0 0 9.3 13.06L11.05 13.06A0.27 0.27 0 0 1 11.31 13.35L11.22 15.28A0.72 0.72 0 0 0 12.5 15.75L15.28 12.08A0.72 0.72 0 0 0 14.7 10.94L12.95 10.94A0.27 0.27 0 0 1 12.69 10.65z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const promptIcon: IconDrawing = {
  name: "prompt",
  paths: [
    {
      d: "M17.25 4.63L6.75 4.63C6.1 4.65 5.49 4.73 4.88 4.98C3.56 5.53 2.48 6.7 2.08 8.07C1.93 8.54 1.9 9.01 1.88 9.5L1.88 14.5C1.9 15.15 1.98 15.76 2.23 16.37C2.78 17.69 3.95 18.77 5.32 19.17C5.79 19.32 6.26 19.35 6.75 19.38L17.25 19.38C17.9 19.35 18.51 19.27 19.12 19.02C20.44 18.47 21.52 17.3 21.92 15.93C22.07 15.46 22.1 14.99 22.13 14.5L22.13 9.5C22.1 9.01 22.07 8.54 21.92 8.07C21.52 6.7 20.44 5.53 19.12 4.98C18.51 4.73 17.9 4.65 17.25 4.63zM9.57 9.75L9.57 14.25C9.57 15.52 8.52 16.58 7.25 16.58C5.98 16.58 4.93 15.52 4.93 14.25L4.93 9.75C4.93 8.48 5.98 7.43 7.25 7.43C8.52 7.43 9.57 8.48 9.57 9.75zM11 11.21L17 11.21C17.43 11.22 17.79 11.56 17.79 12C17.79 12.44 17.43 12.78 17 12.79L11 12.79C10.57 12.78 10.21 12.44 10.21 12C10.21 11.56 10.57 11.22 11 11.21z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M7.25 9.75v4.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const modelIcon: IconDrawing = {
  name: "model",
  paths: [
    {
      d: "M3 5.75a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M3 18.25a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M14.27 9.69L8.17 6.13C7.63 5.83 6.94 6 6.63 6.53C6.32 7.07 6.51 7.76 7.03 8.07L13.77 12L7.03 15.93C6.51 16.25 6.31 16.93 6.63 17.47C6.94 18.01 7.63 18.17 8.17 17.87L14.44 14.21C13.62 12.85 13.6 11.12 14.27 9.69zM6.63 8.25L6.63 15.75C6.62 16.36 6.12 16.88 5.5 16.88C4.88 16.88 4.38 16.36 4.38 15.75L4.38 8.25C4.38 7.64 4.88 7.13 5.5 7.13C6.12 7.13 6.62 7.64 6.63 8.25z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M15 12a2.9 2.9 0 1 0 5.8 0 2.9 2.9 0 1 0-5.8 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:17.9px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const contextIcon: IconDrawing = {
  name: "context",
  paths: [
    {
      d: "M7.5 3.5h-1A3 3 0 0 0 3.5 6.5v11a3 3 0 0 0 3 3h1M16.5 3.5h1a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3h-1",
      "stroke-width": "2.25",
    },
    {
      d: "M8.5 9.5h7M8.5 14.5h4.25",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const knowledgeIcon: IconDrawing = {
  name: "knowledge",
  paths: [
    {
      d: "M17.75 2.03L7.25 2.03C6.86 2.04 6.49 2.07 6.11 2.18C5.03 2.51 4.09 3.37 3.66 4.41C3.46 4.89 3.4 5.38 3.38 5.9L3.38 18.1C3.4 18.62 3.46 19.11 3.66 19.59C4.09 20.63 5.03 21.49 6.11 21.82C6.49 21.93 6.86 21.96 7.25 21.98L17.75 21.98C18.13 21.96 18.5 21.91 18.85 21.76C19.63 21.44 20.27 20.75 20.51 19.94C20.59 19.66 20.61 19.39 20.63 19.1L20.63 4.9C20.57 4.12 20.5 3.33 19.91 2.74C19.32 2.15 18.53 2.08 17.75 2.03zM10.4 6.08L9.91 7.51L8.48 8C8.15 8.14 7.85 8.3 7.64 8.6C7.25 9.16 7.25 10.04 7.65 10.6C7.86 10.9 8.17 11.06 8.5 11.2L9.91 11.69L10.4 13.12C10.54 13.45 10.7 13.75 11 13.96C11.56 14.35 12.44 14.35 13 13.95C13.3 13.74 13.46 13.43 13.6 13.1L14.09 11.69L15.52 11.2C15.85 11.06 16.15 10.9 16.36 10.6C16.75 10.04 16.75 9.16 16.35 8.6C16.14 8.3 15.83 8.14 15.5 8L14.09 7.51L13.6 6.08C13.46 5.75 13.3 5.45 13 5.24C12.44 4.85 11.56 4.85 11 5.24C10.7 5.45 10.54 5.75 10.4 6.08zM16 16.61C16.43 16.62 16.79 16.96 16.79 17.4C16.79 17.84 16.43 18.18 16 18.19L8 18.19C7.57 18.18 7.21 17.84 7.21 17.4C7.21 16.96 7.57 16.62 8 16.61L16 16.61z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M11.53 6.49A0.5 0.5 0 0 1 12.47 6.49L13.1 8.32A0.3 0.3 0 0 0 13.28 8.5L15.11 9.13A0.5 0.5 0 0 1 15.11 10.07L13.28 10.7A0.3 0.3 0 0 0 13.1 10.88L12.47 12.71A0.5 0.5 0 0 1 11.53 12.71L10.9 10.88A0.3 0.3 0 0 0 10.72 10.7L8.89 10.07A0.5 0.5 0 0 1 8.89 9.13L10.72 8.5A0.3 0.3 0 0 0 10.9 8.32z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 9.6px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const sourceIcon: IconDrawing = {
  name: "source",
  paths: [
    { d: "M3.25 7.25h8.75M3.25 13h17.5M3.25 18.75h11.5", "stroke-width": "2.25" },
    {
      d: "M15.3 6.75a2.7 2.7 0 1 0 5.4 0 2.7 2.7 0 1 0 -5.4 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:18px 6.75px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const citationIcon: IconDrawing = {
  name: "citation",
  paths: [
    {
      d: "M8 3.75H6A2.25 2.25 0 0 0 3.75 6v12A2.25 2.25 0 0 0 6 20.25h2M16 3.75h2A2.25 2.25 0 0 1 20.25 6v12A2.25 2.25 0 0 1 18 20.25h-2",
      "stroke-width": "2.25",
    },
    {
      d: "M9.75 9.75L12.5 8v8.25",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const evaluateIcon: IconDrawing = {
  name: "evaluate",
  paths: [
    { d: "M13 6.75h7.5M13 17.25h7.5M4 14.9l4.6 4.6M8.6 14.9L4 19.5", "stroke-width": "2.25" },
    {
      d: "M3.5 7.1l2 2 4-4.6",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const guardrailIcon: IconDrawing = {
  name: "guardrail",
  paths: [
    {
      d: "M14.22 4.45L11.12 12.95C10.92 13.5 10.93 14.08 11.15 14.63L9.75 14.63L9.78 14.55L12.88 6.05C13.08 5.5 13.07 4.92 12.85 4.38L14.25 4.38L14.22 4.45zM18.55 4.38C18.77 4.92 18.78 5.5 18.58 6.05L15.48 14.55L15.45 14.63L18.65 14.63C19.6 14.56 20.54 14.47 21.26 13.76C21.97 13.04 22.06 12.1 22.13 11.15L22.13 7.85C22.08 7.1 22.03 6.39 21.64 5.73C20.99 4.65 19.73 4.38 18.55 4.38zM8.55 4.38L8.52 4.45L5.42 12.95C5.22 13.5 5.23 14.09 5.45 14.63C4.01 14.63 2.69 13.83 2.13 12.48C1.95 12.05 1.9 11.61 1.88 11.15L1.88 7.85C1.9 7.39 1.95 6.95 2.13 6.52C2.52 5.58 3.36 4.81 4.33 4.52C4.67 4.42 5 4.39 5.35 4.38L8.55 4.38z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M5.63 14.98L5.63 19.5C5.63 20.11 6.13 20.63 6.75 20.63C7.37 20.63 7.87 20.11 7.88 19.5L7.88 16.06C6.96 16.14 6.12 15.75 5.63 14.98zM18.38 13.75L18.38 19.5C18.37 20.11 17.87 20.63 17.25 20.63C16.63 20.63 16.13 20.11 16.13 19.5L16.13 13.75C16.13 13.14 16.63 12.63 17.25 12.63C17.87 12.63 18.37 13.14 18.38 13.75z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M7.6 13.75l3.1-8.5M13.3 13.75l3.1-8.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const budgetIcon: IconDrawing = {
  name: "budget",
  paths: [
    {
      d: "M13.13 17.21C13.9 17.03 14.63 16.69 15.18 16.08C16.16 14.98 16.1 13.23 14.98 12.24C14.45 11.78 13.79 11.49 13.13 11.28C12.57 11.1 12 11 11.45 10.82C11.01 10.67 10.24 10.4 10.4 9.79C10.54 9.28 11.18 9.17 11.62 9.14C12.16 9.1 12.83 9.1 13.28 9.47C13.57 9.71 13.58 10.08 13.79 10.37C14.2 10.92 15.04 10.98 15.51 10.48C15.95 10.03 15.84 9.46 15.62 8.92C15.39 8.35 15.01 7.85 14.49 7.5C14.06 7.22 13.61 7.09 13.13 6.97C13.13 6.55 13.19 6.1 12.96 5.72C12.53 5 11.44 5.01 11.02 5.75C10.81 6.11 10.88 6.55 10.88 6.95C10.1 7.12 9.36 7.31 8.81 7.92C7.79 9.06 7.91 11.01 9.04 12.02C9.58 12.49 10.25 12.79 10.93 13.01C11.58 13.22 11.67 13.2 12.22 13.35C12.68 13.47 13.78 13.71 13.6 14.41C13.46 14.92 12.82 15.03 12.38 15.06C11.84 15.1 11.17 15.1 10.72 14.73C10.42 14.49 10.42 14.1 10.19 13.81C9.77 13.28 8.96 13.23 8.49 13.72C8.05 14.17 8.16 14.75 8.38 15.28C8.61 15.85 8.99 16.35 9.51 16.7C9.94 16.98 10.39 17.11 10.88 17.23C10.88 17.73 10.8 18.24 11.15 18.64C11.24 18.73 11.41 18.92 11.54 18.93C11.7 18.94 11.86 18.94 12.01 18.93C12.17 18.93 12.34 18.93 12.5 18.91C12.6 18.89 12.72 18.77 12.79 18.71C13.2 18.3 13.13 17.75 13.13 17.21zM3.02 6.81C3.54 5.95 4.13 5.16 4.86 4.47C5.15 4.2 5.45 3.89 5.81 3.7C6.24 3.48 6.79 3.58 7.13 3.94C7.58 4.42 7.51 5.18 7 5.6C6.5 6.01 6.03 6.45 5.62 6.97C5.46 7.17 5.31 7.38 5.17 7.6C5.05 7.78 4.95 7.99 4.8 8.15C4.47 8.49 3.95 8.59 3.52 8.39C2.94 8.13 2.68 7.37 3.02 6.81zM1.73 13.45C1.6 12.45 1.59 11.47 1.73 10.47C1.85 9.7 1.99 8.69 2.96 8.64C3.53 8.61 4.05 9.03 4.13 9.59C4.18 9.88 4.08 10.14 4.03 10.42C3.95 10.8 3.9 11.18 3.88 11.57C3.86 11.96 3.87 12.35 3.91 12.74C3.95 13.23 4.03 13.66 3.67 14.05C3.05 14.72 1.84 14.38 1.73 13.45z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M12 2.75A9.25 9.25 0 1 1 4.71 17.69",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const artifactIcon: IconDrawing = {
  name: "artifact",
  paths: [
    {
      d: "M17.25 2.63L6.75 2.63C6.26 2.65 5.79 2.68 5.32 2.83C3.95 3.23 2.78 4.31 2.23 5.63C1.98 6.24 1.9 6.85 1.88 7.5L1.88 16.5C1.9 17.15 1.98 17.76 2.23 18.37C2.78 19.69 3.95 20.77 5.32 21.17C5.79 21.32 6.26 21.35 6.75 21.38L17.25 21.38C17.74 21.35 18.21 21.32 18.68 21.17C20.05 20.77 21.22 19.69 21.77 18.37C22.02 17.76 22.1 17.15 22.13 16.5L22.13 7.5C22.1 7.01 22.07 6.54 21.92 6.07C21.52 4.7 20.44 3.53 19.12 2.98C18.51 2.73 17.9 2.65 17.25 2.63zM6.25 6.46L8.75 6.46C9.18 6.47 9.54 6.81 9.54 7.25C9.54 7.69 9.18 8.03 8.75 8.04L6.25 8.04C5.82 8.03 5.46 7.69 5.46 7.25C5.46 6.81 5.82 6.47 6.25 6.46zM11.8 8.98L11.21 10.71L9.48 11.3C9.15 11.44 8.85 11.6 8.64 11.9C8.25 12.46 8.25 13.34 8.65 13.9C8.86 14.2 9.17 14.36 9.5 14.5L11.21 15.09L11.8 16.82C11.94 17.15 12.1 17.45 12.4 17.66C12.96 18.05 13.84 18.05 14.4 17.65C14.7 17.44 14.86 17.13 15 16.8L15.59 15.09L17.32 14.5C17.65 14.36 17.95 14.2 18.16 13.9C18.55 13.34 18.55 12.46 18.15 11.9C17.94 11.6 17.63 11.44 17.3 11.3L15.59 10.71L15 8.98C14.86 8.65 14.7 8.35 14.4 8.14C13.84 7.75 12.96 7.75 12.4 8.14C12.1 8.35 11.94 8.65 11.8 8.98z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M12.93 9.39A0.5 0.5 0 0 1 13.87 9.39L14.6 11.51A0.3 0.3 0 0 0 14.79 11.7L16.91 12.43A0.5 0.5 0 0 1 16.91 13.37L14.79 14.1A0.3 0.3 0 0 0 14.6 14.29L13.87 16.41A0.5 0.5 0 0 1 12.93 16.41L12.2 14.29A0.3 0.3 0 0 0 12.01 14.1L9.89 13.37A0.5 0.5 0 0 1 9.89 12.43L12.01 11.7A0.3 0.3 0 0 0 12.2 11.51z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:13.4px 12.9px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const skillIcon: IconDrawing = {
  name: "skill",
  paths: [
    {
      d: "M5.25 6.13C4.47 6.18 3.68 6.25 3.09 6.84C2.5 7.43 2.43 8.22 2.38 9L2.38 18.75C2.43 19.53 2.5 20.32 3.09 20.91C3.68 21.5 4.47 21.57 5.25 21.63L15.75 21.63C16.13 21.61 16.5 21.56 16.85 21.41C17.63 21.09 18.27 20.4 18.51 19.59C18.59 19.31 18.61 19.04 18.63 18.75L18.63 17.29C19.98 17.39 21.39 16.71 22.08 15.5C22.45 14.83 22.56 14.03 22.47 13.27C22.26 11.38 20.47 10.08 18.63 10.21L18.63 9C18.61 8.71 18.59 8.44 18.51 8.16C18.27 7.35 17.63 6.66 16.85 6.34C16.5 6.19 16.13 6.14 15.75 6.13L14.04 6.13C14.14 4.77 13.46 3.36 12.25 2.67C11.58 2.3 10.78 2.19 10.02 2.28C8.13 2.49 6.83 4.28 6.96 6.13L5.25 6.13zM9.65 12.62C9.44 12.41 9.25 12.19 8.99 12.04C8.44 11.68 7.74 11.58 7.1 11.77C6.26 12.01 5.61 12.73 5.46 13.6C5.33 14.35 5.58 15.11 6.11 15.64L8.11 17.64C9.05 18.57 10.6 18.53 11.48 17.55L15.23 13.35C16.07 12.4 16 10.91 15.05 10.07C14.1 9.22 12.61 9.31 11.77 10.25L9.65 12.62z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M7.75 14l2 2 3.75-4.2",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const queueIcon: IconDrawing = {
  name: "queue",
  paths: [
    { d: "M4.1 13.75h15.8M4.1 19h15.8", "stroke-width": "2.25" },
    {
      d: "M5.65 3.75h12.7a2.4 2.4 0 0 1 2.4 2.4v0.7a2.4 2.4 0 0 1-2.4 2.4h-12.7a2.4 2.4 0 0 1-2.4-2.4v-0.7a2.4 2.4 0 0 1 2.4-2.4z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
    },
  ],
};
export const takeoverIcon: IconDrawing = {
  name: "takeover",
  paths: [
    {
      d: "M2.75 19.4a5.7 5.4 0 0 1 11.4 0 0.85 0.85 0 0 1-0.85 0.85H3.6a0.85 0.85 0 0 1-0.85-0.85z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M4.9 7.4a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M21.25 10h-5.5M18.75 7l-3 3 3 3",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    },
  ],
};
export const instantIcon: IconDrawing = {
  name: "instant",
  paths: [
    {
      d: "M13.34 6.21A1.15 1.15 0 0 0 11.28 5.46L6.36 11.97A1.15 1.15 0 0 0 7.27 13.8L10.46 13.8A0.39 0.39 0 0 1 10.84 14.21L10.66 17.79A1.15 1.15 0 0 0 12.72 18.54L17.64 12.03A1.15 1.15 0 0 0 16.73 10.2L13.54 10.2A0.39 0.39 0 0 1 13.16 9.79z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const messageIcon: IconDrawing = {
  name: "message",
  paths: [
    {
      d: "M3.67 16.96L3.24 19.67C3.2 19.99 3.2 20.29 3.32 20.59C3.55 21.15 4.15 21.6 4.76 21.67C5.09 21.7 5.37 21.61 5.67 21.49L9.18 19.85C11.38 20.35 13.72 20.3 15.86 19.55C17.35 19.03 18.71 18.16 19.81 17.03C20.64 16.18 21.31 15.16 21.7 14.03C22.37 12.08 22.26 9.82 21.37 7.97C20.57 6.3 19.15 4.94 17.56 4.02C15.87 3.05 13.94 2.63 12 2.63C10.06 2.63 8.13 3.05 6.44 4.02C4.85 4.94 3.44 6.29 2.64 7.95C2.11 9.04 1.92 10.18 1.88 11.37C1.83 12.64 1.99 13.87 2.49 15.04C2.8 15.75 3.21 16.35 3.67 16.96zM10.1 9.7C11.12 8.58 13.1 8.52 14.1 9.7C14.76 8.98 15.65 8.75 16.6 8.89C17.08 8.96 17.56 9.14 17.91 9.49C18.46 10.04 18.61 10.91 18.54 11.66C18.44 12.75 17.59 13.7 16.51 13.9C15.55 14.09 14.61 13.73 14 12.99C13.73 13.32 13.38 13.6 12.98 13.76C11.95 14.19 10.62 13.95 9.9 13.1C9.24 13.82 8.36 14.05 7.4 13.91C6.92 13.84 6.44 13.66 6.09 13.31C5.45 12.68 5.37 11.64 5.49 10.8C5.56 10.32 5.74 9.84 6.09 9.49C6.6 8.98 7.31 8.87 8 8.85C8.82 8.83 9.57 9.08 10.1 9.7z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M6.65 11.4a1.35 1.35 0 1 0 2.7 0 1.35 1.35 0 1 0-2.7 0zM10.65 11.4a1.35 1.35 0 1 0 2.7 0 1.35 1.35 0 1 0-2.7 0zM14.65 11.4a1.35 1.35 0 1 0 2.7 0 1.35 1.35 0 1 0-2.7 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
    },
  ],
};
export const conversationIcon: IconDrawing = {
  name: "conversation",
  paths: [
    {
      d: "M12.75 2.38L6.25 2.38C5.67 2.4 5.11 2.47 4.57 2.7C3.39 3.18 2.42 4.24 2.06 5.47C1.93 5.89 1.89 6.31 1.88 6.75L1.88 9.45C1.9 10.08 1.97 10.68 2.23 11.27C2.49 11.85 2.88 12.29 3.33 12.72L3.33 14.35C3.34 14.66 3.38 14.95 3.55 15.22C4.06 16.04 5.19 16.21 5.94 15.64L8.41 13.63L9.2 13.63C9.69 12.63 10.51 11.8 11.54 11.38C12.1 11.15 12.66 11.08 13.25 11.05L16.75 11.05C17 10.47 17.11 9.88 17.13 9.25L17.13 6.75C17.11 6.31 17.07 5.89 16.94 5.47C16.58 4.24 15.61 3.18 14.43 2.7C13.89 2.47 13.33 2.4 12.75 2.38z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M13.25 12.25h4.75a3.25 3.25 0 0 1 3.25 3.25v1.1a3.25 3.25 0 0 1-1.4 2.7v1.3a0.7 0.7 0 0 1-1.15 0.55l-1.6-1.3h-3.85a3.25 3.25 0 0 1-3.25-3.25v-1.1a3.25 3.25 0 0 1 3.25-3.25z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:15.5px 16px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const commentIcon: IconDrawing = {
  name: "comment",
  paths: [
    {
      d: "M17 2.63L7 2.63C6.32 2.66 5.67 2.74 5.03 3C3.65 3.57 2.51 4.81 2.09 6.25C1.94 6.74 1.9 7.23 1.88 7.75L1.88 13.25C1.91 13.93 1.99 14.58 2.25 15.22C2.77 16.47 3.83 17.52 5.09 18.02C5.48 18.18 5.87 18.26 6.28 18.33L6.28 20.01C6.3 20.35 6.35 20.66 6.53 20.95C6.88 21.5 7.6 21.84 8.24 21.78C8.58 21.74 8.86 21.58 9.14 21.39L13 18.38L17 18.38C17.68 18.34 18.33 18.26 18.97 18C20.35 17.43 21.49 16.19 21.91 14.75C22.06 14.26 22.1 13.77 22.13 13.25L22.13 7.75C22.09 7.07 22.01 6.42 21.75 5.78C21.18 4.4 19.94 3.26 18.5 2.84C18.01 2.69 17.52 2.65 17 2.63zM16.5 6.18L7.5 6.18C6.48 6.18 5.55 6.87 5.27 7.85C4.97 8.86 5.42 9.96 6.31 10.5C5.42 11.04 4.97 12.14 5.27 13.15C5.55 14.13 6.48 14.82 7.5 14.83L12 14.83C12.94 14.82 13.81 14.24 14.16 13.36C14.51 12.49 14.28 11.48 13.61 10.83L16.5 10.83C17.77 10.82 18.83 9.77 18.83 8.5C18.83 7.23 17.77 6.18 16.5 6.18z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M7.5 8.5h9M7.5 12.5h4.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const mentionIcon: IconDrawing = {
  name: "mention",
  paths: [
    {
      d: "M16.88 12.9C16.88 13.47 16.93 13.97 17.35 14.4C17.94 14.99 19.1 15.09 19.72 14.47C20.05 14.14 20.1 13.69 20.13 13.25L20.13 12C20.08 11.06 20 10.18 19.7 9.29C18.92 7 16.97 5.13 14.72 4.3C12.19 3.38 9.11 3.9 6.99 5.55C5.78 6.49 4.89 7.81 4.35 9.24C4.03 10.07 3.85 10.96 3.83 11.86C3.79 14.25 4.93 16.74 6.77 18.27C8.17 19.44 10.02 20.08 11.84 20.15C13.02 20.19 14.2 19.96 15.28 19.46C15.56 19.33 15.83 19.19 16.09 19.03C16.48 18.79 16.92 18.33 17.43 18.28C18.25 18.2 18.89 19.03 18.6 19.8C18.39 20.36 17.65 20.72 17.22 20.98C16.24 21.57 15.17 22 14.04 22.23C11.05 22.83 7.66 21.96 5.32 20.01C2.97 18.05 1.52 14.87 1.57 11.82C1.62 8.77 3.19 5.64 5.6 3.77C8.01 1.89 11.43 1.15 14.4 1.85C17.73 2.64 20.73 5.28 21.83 8.54C22.22 9.68 22.32 10.8 22.38 12L22.38 13.25C22.3 14.31 22.2 15.36 21.41 16.16C20.63 16.93 19.54 17.1 18.5 17.13C17.57 17.15 16.54 16.94 15.8 16.34C15.52 16.11 15.47 16.02 15.25 15.74C16.1 14.98 16.64 14.02 16.88 12.9z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M8.25 12a3.75 3.75 0 1 0 7.5 0 3.75 3.75 0 1 0-7.5 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const channelIcon: IconDrawing = {
  name: "channel",
  paths: [
    { d: "M9.75 4L7.25 20M16.75 4l-2.5 16", "stroke-width": "2.25" },
    {
      d: "M4.5 9h15.75M3.75 15h15.75",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const sendIcon: IconDrawing = {
  name: "send",
  style:
    "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*1.5px),calc(var(--culmen-icon-play,0)*-1.5px))",
  paths: [
    {
      d: "M16.02 20.2L21.72 4.65C21.82 4.3 21.89 3.97 21.81 3.61C21.66 2.94 21.05 2.34 20.39 2.19C20.03 2.11 19.7 2.18 19.35 2.28L3.8 7.98C3.39 8.16 3.01 8.35 2.73 8.73C2.23 9.42 2.18 10.52 2.63 11.25C2.87 11.65 3.22 11.87 3.62 12.09L8.65 14.67C8.07 13.74 8.19 12.54 8.96 11.76L12.96 7.76C13.82 6.9 15.23 6.85 16.14 7.66C17.14 8.54 17.17 10.1 16.24 11.04L12.24 15.04C11.47 15.81 10.25 15.94 9.33 15.35L11.91 20.38C12.13 20.78 12.35 21.13 12.75 21.37C13.48 21.82 14.58 21.77 15.27 21.27C15.64 21 15.84 20.62 16.02 20.2z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    { d: "M10.6 13.4l4-4", stroke: "var(--culmen-icon-peak,currentColor)", "stroke-width": "2.25" },
  ],
};
export const replyIcon: IconDrawing = {
  name: "reply",
  style:
    "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
  paths: [
    { d: "M9 4.75l-5.5 5.5 5.5 5.5M3.75 10.25h9.75a7 7 0 0 1 7 7v1.5", "stroke-width": "2.25" },
  ],
};
export const forwardIcon: IconDrawing = {
  name: "forward",
  style:
    "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
  paths: [
    { d: "M15 4.75l5.5 5.5-5.5 5.5M20.25 10.25H10.5a7 7 0 0 0-7 7v1.5", "stroke-width": "2.25" },
  ],
};
export const mailIcon: IconDrawing = {
  name: "mail",
  paths: [
    {
      d: "M17.5 3.88L6.5 3.88C5.88 3.9 5.3 3.98 4.72 4.21C3.48 4.73 2.45 5.85 2.07 7.14C1.93 7.59 1.9 8.03 1.88 8.5L1.88 15.5C1.9 15.97 1.93 16.41 2.07 16.86C2.45 18.15 3.48 19.27 4.72 19.79C5.3 20.02 5.88 20.1 6.5 20.13L17.5 20.13C17.97 20.1 18.41 20.07 18.86 19.93C20.15 19.55 21.27 18.52 21.79 17.28C22.02 16.7 22.1 16.12 22.13 15.5L22.13 8.5C22.1 7.88 22.02 7.3 21.79 6.72C21.27 5.48 20.15 4.45 18.86 4.07C18.41 3.93 17.97 3.9 17.5 3.88zM11.78 10.36L8.43 7.76C7.42 6.99 5.94 7.17 5.16 8.17C4.38 9.18 4.58 10.65 5.57 11.44L8.92 14.04C9.18 14.21 9.43 14.4 9.69 14.56C10.39 14.96 11.18 15.22 12 15.22C12.82 15.23 13.6 14.96 14.3 14.56C14.57 14.4 14.81 14.21 15.07 14.04L18.43 11.44C19.46 10.61 19.63 9.07 18.75 8.06C17.94 7.15 16.54 7.03 15.57 7.76L12.23 10.36C12.07 10.47 11.94 10.47 11.78 10.36z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M7 9.6l3.35 2.6a2.7 2.7 0 0 0 3.3 0L17 9.6",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
    },
  ],
};
export const mailOpenIcon: IconDrawing = {
  name: "mail-open",
  paths: [
    {
      d: "M1.88 9.9L1.88 17.25C1.9 17.83 1.97 18.39 2.2 18.93C2.68 20.11 3.74 21.08 4.97 21.44C5.39 21.57 5.81 21.61 6.25 21.63L17.75 21.63C18.19 21.61 18.61 21.57 19.03 21.44C20.26 21.08 21.32 20.11 21.8 18.93C22.03 18.39 22.1 17.83 22.13 17.25L22.13 9.9C22.09 9.23 22.01 8.61 21.68 8.01C21.35 7.41 20.86 7 20.32 6.61L14.12 2.71C13.44 2.34 12.79 2.04 12 2.04C11.21 2.04 10.56 2.34 9.88 2.71L3.68 6.61C3.14 7 2.65 7.41 2.32 8C1.99 8.6 1.91 9.23 1.88 9.9zM11.74 12.8L8.34 10.4C7.3 9.68 5.83 9.92 5.1 10.96C4.37 12 4.63 13.46 5.66 14.2L9.06 16.6C9.3 16.75 9.54 16.91 9.79 17.05C10.47 17.4 11.23 17.62 12 17.63C12.77 17.63 13.52 17.41 14.2 17.05C14.45 16.92 14.68 16.76 14.93 16.61L18.34 14.2C19.37 13.46 19.63 12 18.9 10.96C18.17 9.92 16.7 9.68 15.66 10.4L12.27 12.79C12.09 12.91 11.93 12.91 11.74 12.8z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M7 12.3l3.4 2.4a2.8 2.8 0 0 0 3.2 0l3.4-2.4",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
    },
  ],
};
export const inboxIcon: IconDrawing = {
  name: "inbox",
  paths: [
    {
      d: "M16.75 2.63L7.25 2.63C6.57 2.66 5.92 2.74 5.28 3C3.9 3.57 2.76 4.81 2.34 6.25C2.19 6.74 2.15 7.23 2.13 7.75L2.13 16.25C2.15 16.77 2.19 17.26 2.34 17.75C2.76 19.19 3.9 20.43 5.28 21C5.92 21.26 6.57 21.34 7.25 21.38L16.75 21.38C17.27 21.35 17.76 21.31 18.25 21.16C19.69 20.74 20.93 19.6 21.5 18.22C21.76 17.58 21.84 16.93 21.88 16.25L21.88 7.75C21.84 7.07 21.76 6.42 21.5 5.78C20.93 4.4 19.69 3.26 18.25 2.84C17.76 2.69 17.27 2.65 16.75 2.63zM8.6 10.93L6.5 10.93C5.23 10.93 4.18 11.98 4.18 13.25C4.18 14.52 5.23 15.57 6.5 15.58L7.26 15.58L7.99 16.82C8.41 17.53 9.17 17.97 10 17.98L14 17.98C14.83 17.97 15.59 17.53 16.01 16.82L16.74 15.58L17.5 15.58C18.77 15.57 19.83 14.52 19.83 13.25C19.83 11.98 18.77 10.93 17.5 10.93L15.4 10.93C14.57 10.93 13.81 11.37 13.39 12.08L12.66 13.33L11.34 13.33L10.61 12.08C10.19 11.37 9.43 10.93 8.6 10.93z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M6.5 13.25h2.1l1.4 2.4h4l1.4-2.4h2.1",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const personIcon: IconDrawing = {
  name: "person",
  paths: [
    {
      d: "M4.25 20a7.75 6.25 0 0 1 15.5 0 0.9 0.9 0 0 1-0.9 0.9H5.15a0.9 0.9 0 0 1-0.9-0.9z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M8.15 6.75a3.85 3.85 0 1 0 7.7 0 3.85 3.85 0 1 0-7.7 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1px))",
    },
  ],
};
export const peopleIcon: IconDrawing = {
  name: "people",
  paths: [
    {
      d: "M2.75 19.6a6 5.4 0 0 1 12 0 0.85 0.85 0 0 1-0.85 0.85H3.6a0.85 0.85 0 0 1-0.85-0.85z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M5.35 7.75a3.4 3.4 0 1 0 6.8 0 3.4 3.4 0 1 0-6.8 0z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M16.1 4.6a3.4 3.4 0 0 1 0 6.3M18 14.9a6 6 0 0 1 3 4.6",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
    },
  ],
};
export const personAddIcon: IconDrawing = {
  name: "person-add",
  paths: [
    {
      d: "M2.75 19.4a6 5.4 0 0 1 12 0 0.85 0.85 0 0 1-0.85 0.85H3.6a0.85 0.85 0 0 1-0.85-0.85z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M5.25 7.4a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M18.25 7.25v6M15.25 10.25h6",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:18.25px 10.25px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const personCheckIcon: IconDrawing = {
  name: "person-check",
  paths: [
    {
      d: "M2.75 19.4a6 5.4 0 0 1 12 0 0.85 0.85 0 0 1-0.85 0.85H3.6a0.85 0.85 0 0 1-0.85-0.85z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M5.25 7.4a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M15.4 10.5l2 2 3.85-4.3",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const personRemoveIcon: IconDrawing = {
  name: "person-remove",
  paths: [
    {
      d: "M2.75 19.4a6 5.4 0 0 1 12 0 0.85 0.85 0 0 1-0.85 0.85H3.6a0.85 0.85 0 0 1-0.85-0.85z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M5.25 7.4a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M16 8.1l4.4 4.4M20.4 8.1L16 12.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:18.25px 10.25px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const accountIcon: IconDrawing = {
  name: "account",
  paths: [
    {
      d: "M4.84 4.84C3.67 6.01 2.77 7.43 2.29 9.03C1.63 11.24 1.73 13.75 2.62 15.89C3.13 17.12 3.9 18.22 4.84 19.16C6.01 20.33 7.43 21.23 9.03 21.71C11.24 22.37 13.75 22.27 15.89 21.38C17.12 20.87 18.22 20.1 19.16 19.16C20.1 18.22 20.87 17.12 21.38 15.89C22.27 13.75 22.37 11.24 21.71 9.03C21.23 7.43 20.33 6.01 19.16 4.84C18.22 3.9 17.12 3.13 15.89 2.62C13.75 1.73 11.24 1.63 9.03 2.29C7.43 2.77 6.01 3.67 4.84 4.84zM10.41 12.44C9.34 12.75 8.36 13.31 7.63 14.18C7.03 14.91 6.7 15.81 6.7 16.75C6.7 17.27 6.8 17.83 7.19 18.21C7.59 18.61 8.12 18.66 8.65 18.7L15.35 18.7C15.88 18.68 16.42 18.6 16.81 18.21C17.19 17.84 17.31 17.26 17.3 16.75C17.28 15.96 17.09 15.22 16.66 14.56C15.94 13.49 14.81 12.79 13.59 12.44C14.68 11.87 15.47 10.81 15.58 9.57C15.64 8.98 15.56 8.37 15.34 7.82C14.8 6.51 13.43 5.55 12 5.6C11.03 5.63 10.02 5.78 9.3 6.5C8.8 7 8.55 7.67 8.46 8.36C8.37 8.98 8.37 9.65 8.55 10.26C8.83 11.21 9.54 11.99 10.41 12.44z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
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
};
export const identityIcon: IconDrawing = {
  name: "identity",
  paths: [
    {
      d: "M17.25 3.63L6.75 3.63C6.26 3.65 5.79 3.68 5.32 3.83C3.95 4.23 2.78 5.31 2.23 6.63C1.98 7.24 1.9 7.85 1.88 8.5L1.88 15.5C1.9 16.15 1.98 16.76 2.23 17.37C2.78 18.69 3.95 19.77 5.32 20.17C5.79 20.32 6.26 20.35 6.75 20.38L17.25 20.38C17.74 20.35 18.21 20.32 18.68 20.17C20.05 19.77 21.22 18.69 21.77 17.37C22.02 16.76 22.1 16.15 22.13 15.5L22.13 8.5C22.1 8.01 22.07 7.54 21.92 7.07C21.52 5.7 20.44 4.53 19.12 3.98C18.51 3.73 17.9 3.65 17.25 3.63zM7.55 11.87C6.71 12.03 5.88 12.22 5.26 12.86C4.59 13.55 4.26 14.81 4.64 15.73C4.94 16.46 5.63 16.87 6.4 16.9L11 16.9C11.52 16.87 12.04 16.81 12.43 16.43C12.79 16.06 12.91 15.5 12.9 15C12.89 14.21 12.7 13.43 12.14 12.86C11.52 12.22 10.69 12.03 9.85 11.87C10.62 11.52 11.24 10.87 11.48 10.05C11.63 9.56 11.63 9.03 11.55 8.52C11.48 7.97 11.28 7.43 10.88 7.03C10.31 6.46 9.47 6.3 8.7 6.3C7.93 6.3 7.09 6.46 6.53 7.03C6.12 7.43 5.92 7.97 5.85 8.52C5.77 9.03 5.77 9.56 5.92 10.05C6.16 10.87 6.78 11.52 7.55 11.87zM17.75 9.21L14.25 9.21C13.82 9.22 13.46 9.56 13.46 10C13.46 10.44 13.82 10.78 14.25 10.79L17.75 10.79C18.18 10.78 18.54 10.44 18.54 10C18.54 9.56 18.18 9.22 17.75 9.21zM17.75 13.21L14.25 13.21C13.82 13.22 13.46 13.56 13.46 14C13.46 14.44 13.82 14.78 14.25 14.79L17.75 14.79C18.18 14.78 18.54 14.44 18.54 14C18.54 13.56 18.18 13.22 17.75 13.21z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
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
};
export const teamIcon: IconDrawing = {
  name: "team",
  paths: [
    {
      d: "M6.4 19.6a5.6 5 0 0 1 11.2 0 0.85 0.85 0 0 1-0.85 0.85h-9.5a0.85 0.85 0 0 1-0.85-0.85z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M5.4 5.6a2.5 2.5 0 0 0 0 4.9M18.6 5.6a2.5 2.5 0 0 1 0 4.9M4.6 14.2a5 5 0 0 0-2.1 3.2M19.4 14.2a5 5 0 0 1 2.1 3.2",
      "stroke-width": "2.25",
    },
    {
      d: "M8.6 7.6a3.4 3.4 0 1 0 6.8 0 3.4 3.4 0 1 0-6.8 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1px))",
    },
  ],
};
export const roleIcon: IconDrawing = {
  name: "role",
  paths: [
    {
      d: "M2.75 19.4a6 5.4 0 0 1 12 0 0.85 0.85 0 0 1-0.85 0.85H3.6a0.85 0.85 0 0 1-0.85-0.85z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M5.25 7.4a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M17.75 6.1a1 1 0 0 1 0.7 0l2.4 0.85a0.8 0.8 0 0 1 0.55 0.75v2.6c0 2-1.35 3.4-3 4.1a0.8 0.8 0 0 1-0.6 0c-1.65-0.7-3-2.1-3-4.1V7.7a0.8 0.8 0 0 1 0.55-0.75z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:18.1px 10.2px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const reactionIcon: IconDrawing = {
  name: "reaction",
  paths: [
    {
      d: "M2.13 12C2.13 13.62 2.48 15.22 3.25 16.65C4.33 18.63 6.12 20.29 8.21 21.15C9.41 21.65 10.7 21.88 12 21.88C13.3 21.88 14.59 21.65 15.79 21.15C17.88 20.29 19.67 18.63 20.75 16.65C21.52 15.22 21.88 13.62 21.88 12C21.88 10.38 21.52 8.78 20.75 7.35C19.67 5.37 17.88 3.71 15.79 2.85C14.59 2.35 13.3 2.12 12 2.12C10.7 2.12 9.41 2.35 8.21 2.85C6.12 3.71 4.33 5.37 3.25 7.35C2.48 8.78 2.13 10.38 2.13 12zM9.79 10C9.79 9.76 9.82 9.49 9.77 9.25C9.71 8.92 9.44 8.67 9.12 8.62C8.64 8.55 8.22 8.93 8.21 9.4C8.21 9.64 8.18 9.91 8.23 10.15C8.29 10.48 8.56 10.73 8.88 10.78C9.36 10.85 9.78 10.47 9.79 10zM15.79 10C15.79 9.76 15.82 9.49 15.77 9.25C15.71 8.92 15.44 8.67 15.12 8.62C14.64 8.55 14.22 8.93 14.21 9.4C14.21 9.64 14.18 9.91 14.23 10.15C14.29 10.48 14.56 10.73 14.88 10.78C15.36 10.85 15.78 10.47 15.79 10zM9.98 12.78C10.21 13.12 10.46 13.42 10.83 13.63C11.61 14.06 12.7 14.01 13.41 13.47C13.8 13.17 13.99 12.74 14.32 12.4C14.9 11.79 15.78 11.54 16.59 11.75C17.73 12.05 18.48 13.21 18.3 14.37C18.19 15 17.82 15.51 17.44 16C16.89 16.7 16.23 17.29 15.45 17.72C13.64 18.73 11.25 18.84 9.32 18.09C8.23 17.66 7.29 16.92 6.56 16C6.36 15.74 6.08 15.37 5.91 15.02C5.36 13.88 5.84 12.47 6.98 11.91C8.08 11.37 9.31 11.81 9.98 12.78z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M8 14a4.7 4.7 0 0 0 8 0",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const likeIcon: IconDrawing = {
  name: "like",
  style: "transform-origin:4px 20px;transform:rotate(calc(var(--culmen-icon-play,0)*-14deg))",
  paths: [
    {
      d: "M8.25 10.4l3-6.4a1.55 1.55 0 0 1 2.95 0.65V8.9h4.25a2.5 2.5 0 0 1 2.45 3l-1.2 6a2.9 2.9 0 0 1-2.85 2.35h-7.6a1 1 0 0 1-1-1z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    { d: "M4 11v9", stroke: "var(--culmen-icon-peak,currentColor)", "stroke-width": "2.25" },
  ],
};
export const dislikeIcon: IconDrawing = {
  name: "dislike",
  style: "transform-origin:4px 4px;transform:rotate(calc(var(--culmen-icon-play,0)*14deg))",
  paths: [
    {
      d: "M8.25 13.6l3 6.4a1.55 1.55 0 0 0 2.95-0.65V15.1h4.25a2.5 2.5 0 0 0 2.45-3l-1.2-6a2.9 2.9 0 0 0-2.85-2.35h-7.6a1 1 0 0 0-1 1z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    { d: "M4 13V4", stroke: "var(--culmen-icon-peak,currentColor)", "stroke-width": "2.25" },
  ],
};
export const callIcon: IconDrawing = {
  name: "call",
  style: "transform-origin:8.5px 15.5px;transform:rotate(calc(var(--culmen-icon-swing,0)*14deg))",
  paths: [
    {
      d: "M5.3 3.25h2.5a1.65 1.65 0 0 1 1.55 1.15l0.9 2.8a1.65 1.65 0 0 1-0.5 1.75L8.3 10.2a12 12 0 0 0 5.5 5.5l1.25-1.45a1.65 1.65 0 0 1 1.75-0.5l2.8 0.9a1.65 1.65 0 0 1 1.15 1.55v2.5a2 2 0 0 1-2.15 2.05A17 17 0 0 1 3.25 5.4 2 2 0 0 1 5.3 3.25z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M14.5 3.5a6.3 6.3 0 0 1 6 6",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
    },
  ],
};
export const announcementIcon: IconDrawing = {
  name: "announcement",
  paths: [
    {
      d: "M2.75 9.93A1.9 1.9 0 0 1 4 8.15L13.95 4.53A1.9 1.9 0 0 1 16.5 6.31L16.5 16.19A1.9 1.9 0 0 1 13.95 17.97L4 14.35A1.9 1.9 0 0 1 2.75 12.57z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    { d: "M6.6 15.2l0.7 3.6a2 2 0 0 0 3.95-0.35v-1.4", "stroke-width": "2.25" },
    {
      d: "M20.4 9v4.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const translateIcon: IconDrawing = {
  name: "translate",
  paths: [
    {
      d: "M3 5.6h10.25M8.1 3.25v2.35M11.4 5.6c-0.7 3.9-3.6 7.1-7.9 8.65M5.2 8.9c1 2.2 2.3 3.7 4.4 4.8",
      "stroke-width": "2.25",
    },
    {
      d: "M12.25 20.5l4.4-9.75 4.4 9.75M13.7 17.5h5.9",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
    },
  ],
};
export const languageIcon: IconDrawing = {
  name: "language",
  paths: [
    {
      d: "M17 2.63L7 2.63C6.32 2.66 5.67 2.74 5.03 3C3.65 3.57 2.51 4.81 2.09 6.25C1.94 6.74 1.9 7.23 1.88 7.75L1.88 13.25C1.91 13.93 1.99 14.58 2.25 15.22C2.77 16.47 3.83 17.52 5.09 18.02C5.48 18.18 5.87 18.26 6.28 18.33L6.28 20.01C6.3 20.35 6.35 20.66 6.53 20.95C6.88 21.5 7.6 21.84 8.24 21.78C8.58 21.74 8.86 21.58 9.14 21.39L13 18.38L17 18.38C17.68 18.34 18.33 18.26 18.97 18C20.35 17.43 21.49 16.19 21.91 14.75C22.06 14.26 22.1 13.77 22.13 13.25L22.13 7.75C22.09 7.07 22.01 6.42 21.75 5.78C21.18 4.4 19.94 3.26 18.5 2.84C18.01 2.69 17.52 2.65 17 2.63zM9.88 5.79L6.88 12.44C6.37 13.6 6.88 15 8.04 15.52C9.2 16.04 10.59 15.51 11.12 14.36L11.47 13.58L12.53 13.58L12.88 14.36C13.41 15.51 14.8 16.04 15.96 15.52C17.12 15 17.63 13.6 17.12 12.44L14.12 5.79C13.74 4.98 12.92 4.43 12.02 4.43C11.1 4.42 10.26 4.97 9.88 5.79z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M9 13.4l3-6.65 3 6.65M10.1 11.25h3.8",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const emojiAddIcon: IconDrawing = {
  name: "emoji-add",
  paths: [
    {
      d: "M13.76 4.87C13.47 6 14.02 7.2 15.11 7.65C15.54 7.83 15.97 7.83 16.43 7.83C16.43 8.26 16.42 8.67 16.58 9.09C16.99 10.15 18.12 10.74 19.22 10.53C19.81 12.53 19.78 14.71 18.98 16.66C18.3 18.28 17.1 19.68 15.66 20.66C13.26 22.29 10.01 22.58 7.34 21.48C6.26 21.03 5.3 20.35 4.47 19.53C3.65 18.7 2.97 17.74 2.52 16.66C1.42 13.99 1.71 10.74 3.34 8.34C4.32 6.9 5.72 5.7 7.34 5.02C9.38 4.18 11.68 4.19 13.76 4.87zM9.04 11.8C9.04 11.61 9.06 11.4 9.01 11.21C8.93 10.89 8.65 10.65 8.33 10.62C7.87 10.57 7.47 10.94 7.46 11.4C7.46 11.59 7.44 11.8 7.49 11.99C7.57 12.31 7.85 12.55 8.17 12.58C8.63 12.63 9.03 12.26 9.04 11.8zM14.04 11.8C14.04 11.61 14.06 11.4 14.01 11.21C13.93 10.89 13.65 10.65 13.33 10.62C12.87 10.57 12.47 10.94 12.46 11.4C12.46 11.59 12.44 11.8 12.49 11.99C12.57 12.31 12.85 12.55 13.17 12.58C13.63 12.63 14.03 12.26 14.04 11.8zM10.75 16.35C10.14 16.35 9.54 16.2 9.03 15.87C8.82 15.73 8.64 15.58 8.47 15.4C8.35 15.27 8.23 15.09 8.08 14.98C7.8 14.76 7.4 14.76 7.11 14.98C6.96 15.1 6.86 15.27 6.82 15.47C6.75 15.91 7.07 16.22 7.35 16.52C7.85 17.03 8.45 17.43 9.13 17.66C9.65 17.84 10.2 17.92 10.75 17.92C11.3 17.92 11.85 17.84 12.37 17.66C13.05 17.43 13.65 17.03 14.15 16.52C14.43 16.22 14.75 15.91 14.68 15.47C14.64 15.27 14.54 15.1 14.39 14.98C14.1 14.76 13.7 14.76 13.42 14.98C13.27 15.09 13.15 15.27 13.03 15.4C12.86 15.58 12.68 15.73 12.47 15.87C11.96 16.2 11.36 16.35 10.75 16.35z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M18.75 2.75v5.5M16 5.5h5.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:18.75px 5.5px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const muteIcon: IconDrawing = {
  name: "mute",
  paths: [
    {
      d: "M2.32 5.61C2.03 6.31 1.89 7 1.88 7.75L1.88 13.25C1.91 13.93 1.99 14.58 2.25 15.22C2.77 16.47 3.83 17.52 5.09 18.02C5.48 18.18 5.87 18.26 6.28 18.33L6.28 20.01C6.3 20.35 6.35 20.66 6.53 20.95C6.88 21.5 7.6 21.84 8.24 21.78C8.58 21.74 8.86 21.58 9.14 21.39L13 18.38L15.09 18.38L2.32 5.61zM20.39 17.1C21.09 16.46 21.64 15.67 21.91 14.75C22.06 14.26 22.1 13.77 22.13 13.25L22.13 7.75C22.09 7.07 22.01 6.42 21.75 5.78C21.18 4.4 19.94 3.26 18.5 2.84C18.01 2.69 17.52 2.65 17 2.63L7 2.63C6.66 2.63 6.33 2.66 6 2.71L20.39 17.1z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M3.5 3.5l17 17",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const threadIcon: IconDrawing = {
  name: "thread",
  paths: [
    {
      d: "M6.25 3.25h11.5a3 3 0 0 1 3 3v0.75a3 3 0 0 1-3 3h-11.5a3 3 0 0 1-3-3v-0.75a3 3 0 0 1 3-3z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    { d: "M6.25 10v3.75a3.5 3.5 0 0 0 3.5 3.5h0.25", "stroke-width": "2.25" },
    {
      d: "M15.85 13.9h2.3a2.6 2.6 0 0 1 2.6 2.6v1.55a2.6 2.6 0 0 1-2.6 2.6h-2.3a2.6 2.6 0 0 1-2.6-2.6v-1.55a2.6 2.6 0 0 1 2.6-2.6z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    },
  ],
};
export const tableIcon: IconDrawing = {
  name: "table",
  paths: [
    {
      d: "M17.5 2.88L6.5 2.88C6.03 2.9 5.59 2.93 5.14 3.07C3.85 3.45 2.73 4.48 2.21 5.72C1.98 6.3 1.9 6.88 1.88 7.5L1.88 16.5C1.9 16.97 1.93 17.41 2.07 17.86C2.45 19.15 3.48 20.27 4.72 20.79C5.3 21.02 5.88 21.1 6.5 21.13L17.5 21.13C18.12 21.1 18.7 21.02 19.28 20.79C20.52 20.27 21.55 19.15 21.93 17.86C22.07 17.41 22.1 16.97 22.13 16.5L22.13 7.5C22.1 6.88 22.02 6.3 21.79 5.72C21.27 4.48 20.15 3.45 18.86 3.07C18.41 2.93 17.97 2.9 17.5 2.88zM21.25 8.21L2.75 8.21C2.32 8.22 1.96 8.56 1.96 9C1.96 9.44 2.32 9.78 2.75 9.79L7.96 9.79L7.96 20.25C7.97 20.68 8.31 21.04 8.75 21.04C9.19 21.04 9.53 20.68 9.54 20.25L9.54 9.79L21.25 9.79C21.68 9.78 22.04 9.44 22.04 9C22.04 8.56 21.68 8.22 21.25 8.21zM16.5 10.9L13.5 10.9C12.76 10.95 12.03 11.02 11.48 11.58C10.92 12.13 10.85 12.86 10.8 13.6L10.8 15.5C10.85 16.24 10.92 16.97 11.48 17.52C12.03 18.08 12.76 18.15 13.5 18.2L16.5 18.2C17.59 18.15 18.57 17.57 19 16.54C19.14 16.2 19.18 15.86 19.2 15.5L19.2 13.6C19.15 12.86 19.08 12.13 18.52 11.58C17.97 11.02 17.24 10.95 16.5 10.9z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M13.5 12.1h3a1.5 1.5 0 0 1 1.5 1.5v1.9a1.5 1.5 0 0 1-1.5 1.5h-3a1.5 1.5 0 0 1-1.5-1.5v-1.9a1.5 1.5 0 0 1 1.5-1.5z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:15px 14.6px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const rowAddIcon: IconDrawing = {
  name: "row-add",
  paths: [
    {
      d: "M18.25 2.63L5.75 2.63C5.23 2.65 4.74 2.71 4.26 2.91C3.22 3.34 2.36 4.28 2.03 5.36C1.92 5.74 1.89 6.11 1.88 6.5L1.88 8.75C1.95 9.81 2.05 10.86 2.84 11.66C3.64 12.45 4.69 12.55 5.75 12.63L18.25 12.63C19.31 12.55 20.36 12.45 21.16 11.66C21.95 10.86 22.05 9.81 22.13 8.75L22.13 6.5C22.05 5.44 21.95 4.39 21.16 3.59C20.36 2.8 19.31 2.7 18.25 2.63zM12.79 3.5L12.79 11.75C12.78 12.18 12.44 12.54 12 12.54C11.56 12.54 11.22 12.18 11.21 11.75L11.21 3.5C11.22 3.07 11.56 2.71 12 2.71C12.44 2.71 12.78 3.07 12.79 3.5z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M12 15v6M9 18h6",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 18px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const columnAddIcon: IconDrawing = {
  name: "column-add",
  paths: [
    {
      d: "M8.75 1.88L6.5 1.88C5.44 1.95 4.39 2.05 3.59 2.84C2.8 3.64 2.7 4.69 2.63 5.75L2.63 18.25C2.7 19.31 2.8 20.36 3.59 21.16C4.39 21.95 5.44 22.05 6.5 22.13L8.75 22.13C9.81 22.05 10.86 21.95 11.66 21.16C12.45 20.36 12.55 19.31 12.63 18.25L12.63 5.75C12.55 4.69 12.45 3.64 11.66 2.84C10.86 2.05 9.81 1.95 8.75 1.88zM3.5 11.21L11.75 11.21C12.18 11.22 12.54 11.56 12.54 12C12.54 12.44 12.18 12.78 11.75 12.79L3.5 12.79C3.07 12.78 2.71 12.44 2.71 12C2.71 11.56 3.07 11.22 3.5 11.21z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M18 9v6M15 12h6",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:18px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const pivotIcon: IconDrawing = {
  name: "pivot",
  paths: [
    {
      d: "M4.55 2.75h1.9a1.8 1.8 0 0 1 1.8 1.8v1.9a1.8 1.8 0 0 1-1.8 1.8h-1.9a1.8 1.8 0 0 1-1.8-1.8v-1.9a1.8 1.8 0 0 1 1.8-1.8z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    { d: "M12.25 5.5h8.25M5.5 12.25v8.25", "stroke-width": "2.25" },
    {
      d: "M12 18.75h3.75a3 3 0 0 0 3-3V12M15.9 14.6l2.85-2.85 2.85 2.85",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const formulaIcon: IconDrawing = {
  name: "formula",
  paths: [
    {
      d: "M16.5 4.5c-2.9-1.3-4.9-0.2-5.4 2.9L9.3 17c-0.5 2.9-2.2 3.9-4.8 2.9M6.5 10h8",
      "stroke-width": "2.25",
    },
    {
      d: "M15 13.75l5.25 6M20.25 13.75l-5.25 6",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:17.6px 16.75px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const groupIcon: IconDrawing = {
  name: "group",
  paths: [
    {
      d: "M8 6.5h1.6a1.5 1.5 0 0 1 1.5 1.5v1.6a1.5 1.5 0 0 1-1.5 1.5h-1.6a1.5 1.5 0 0 1-1.5-1.5v-1.6a1.5 1.5 0 0 1 1.5-1.5z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M3.25 7V5.75a2.5 2.5 0 0 1 2.5-2.5H7M17 3.25h1.25a2.5 2.5 0 0 1 2.5 2.5V7M20.75 17v1.25a2.5 2.5 0 0 1-2.5 2.5H17M7 20.75H5.75a2.5 2.5 0 0 1-2.5-2.5V17",
      "stroke-width": "2.25",
    },
    {
      d: "M14.4 12.9h1.6a1.5 1.5 0 0 1 1.5 1.5v1.6a1.5 1.5 0 0 1-1.5 1.5h-1.6a1.5 1.5 0 0 1-1.5-1.5v-1.6a1.5 1.5 0 0 1 1.5-1.5z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:15.25px 15.25px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const chartIcon: IconDrawing = {
  name: "chart",
  paths: [
    {
      d: "M4.5 12.25h0.5a1.5 1.5 0 0 1 1.5 1.5v5.5a1.5 1.5 0 0 1-1.5 1.5h-0.5a1.5 1.5 0 0 1-1.5-1.5v-5.5a1.5 1.5 0 0 1 1.5-1.5z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M11 8h0.5a1.5 1.5 0 0 1 1.5 1.5v9.75a1.5 1.5 0 0 1-1.5 1.5h-0.5a1.5 1.5 0 0 1-1.5-1.5v-9.75a1.5 1.5 0 0 1 1.5-1.5z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M17.9 3.25h0.8a1.9 1.9 0 0 1 1.9 1.9v13.7a1.9 1.9 0 0 1-1.9 1.9h-0.8a1.9 1.9 0 0 1-1.9-1.9v-13.7a1.9 1.9 0 0 1 1.9-1.9z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:18.6px 20.75px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0),calc(1 + var(--culmen-icon-play,0)*-0.4))",
    },
  ],
};
export const chartLineIcon: IconDrawing = {
  name: "chart-line",
  paths: [
    { d: "M3.5 3.5v13.25a3.75 3.75 0 0 0 3.75 3.75H20.5", "stroke-width": "2.25" },
    {
      d: "M7.5 14.5l3.6-4.2 3.2 2.6 5.4-6.8",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const chartAreaIcon: IconDrawing = {
  name: "chart-area",
  paths: [
    { d: "M3.5 3.5v13.25a3.75 3.75 0 0 0 3.75 3.75H20.5", "stroke-width": "2.25" },
    {
      d: "M7.6 12.95a1.4 1.4 0 0 1 0.45-1l2.6-2.6a1.4 1.4 0 0 1 1.9-0.05l1.5 1.3a1.4 1.4 0 0 0 1.9-0.05l2-2a1.3 1.3 0 0 1 2.2 0.95v5.45a1.5 1.5 0 0 1-1.5 1.5h-9.55a1.5 1.5 0 0 1-1.5-1.5z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
    },
  ],
};
export const chartPieIcon: IconDrawing = {
  name: "chart-pie",
  paths: [
    {
      d: "M10 5.2a1.3 1.3 0 0 0-1.6-1.25 8.75 8.75 0 1 0 11.65 11.65A1.3 1.3 0 0 0 18.8 14h-6.3a2.5 2.5 0 0 1-2.5-2.5z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M13.5 4.1a1.25 1.25 0 0 1 1.6-1.2 8.7 8.7 0 0 1 6 6 1.25 1.25 0 0 1-1.2 1.6h-4.4a2 2 0 0 1-2-2z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*1.5px),calc(var(--culmen-icon-play,0)*-1.5px))",
    },
  ],
};
export const chartScatterIcon: IconDrawing = {
  name: "chart-scatter",
  paths: [
    { d: "M3.5 3.5v13.25a3.75 3.75 0 0 0 3.75 3.75H20.5", "stroke-width": "2.25" },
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
};
export const funnelIcon: IconDrawing = {
  name: "funnel",
  paths: [
    {
      d: "M3.1 6.68L8.21 12.87C8.31 13.01 8.37 13.15 8.38 13.33L8.38 18.6C8.42 19.28 8.49 19.95 8.99 20.46C9.5 20.96 10.17 21.03 10.85 21.08L13.15 21.08C13.83 21.03 14.5 20.96 15.01 20.46C15.51 19.95 15.58 19.28 15.63 18.6L15.63 13.33C15.63 13.15 15.69 13.01 15.79 12.87L20.9 6.68C21.19 6.29 21.43 5.9 21.49 5.42C21.6 4.51 21.11 3.47 20.34 2.98C19.93 2.72 19.48 2.65 19 2.63L5 2.63C4.52 2.65 4.07 2.72 3.65 2.98C2.89 3.47 2.4 4.51 2.51 5.42C2.57 5.9 2.81 6.29 3.1 6.68zM14.4 4.68L9.6 4.68C8.33 4.68 7.28 5.73 7.28 7C7.28 8.27 8.33 9.32 9.6 9.32L14.4 9.32C15.67 9.32 16.73 8.27 16.73 7C16.73 5.73 15.67 4.68 14.4 4.68z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M9.6 7h4.8",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
    },
  ],
};
export const heatmapIcon: IconDrawing = {
  name: "heatmap",
  paths: [
    { d: "M5.4 5.4h0.01M5.4 18.6h0.01M12 18.6h0.01", "stroke-width": "2.25" },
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
};
export const trendingUpIcon: IconDrawing = {
  name: "trending-up",
  paths: [
    {
      d: "M12.52 13.44L9.36 10.52C8.91 10.11 8.21 10.14 7.78 10.58L2.18 16.48C1.76 16.95 1.78 17.68 2.27 18.1C2.72 18.49 3.4 18.45 3.82 18.02L8.65 12.93L11.74 15.78C12.15 16.14 12.77 16.18 13.21 15.83C13.61 15.5 13.73 14.92 13.51 14.45C13.08 14.21 12.75 13.87 12.52 13.44z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M14.6 12.4l6.2-6.4M15.25 5.75H21v5.75",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*1.5px),calc(var(--culmen-icon-play,0)*-1.5px))",
    },
  ],
};
export const trendingDownIcon: IconDrawing = {
  name: "trending-down",
  paths: [
    {
      d: "M3.82 5.98L8.65 11.07L11.74 8.22C12.15 7.86 12.77 7.82 13.21 8.17C13.61 8.5 13.73 9.08 13.51 9.55C13.08 9.79 12.75 10.13 12.52 10.56L9.36 13.48C8.91 13.89 8.21 13.86 7.78 13.42L2.18 7.52C1.78 7.09 1.77 6.4 2.19 5.97C2.63 5.51 3.37 5.53 3.82 5.98z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M14.6 11.6l6.2 6.4M15.25 18.25H21V12.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
    },
  ],
};
export const dashboardIcon: IconDrawing = {
  name: "dashboard",
  paths: [
    {
      d: "M5.45 3.25h2.6a2.2 2.2 0 0 1 2.2 2.2v5.6a2.2 2.2 0 0 1-2.2 2.2h-2.6a2.2 2.2 0 0 1-2.2-2.2v-5.6a2.2 2.2 0 0 1 2.2-2.2z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M5.05 16.75h3.4a1.8 1.8 0 0 1 1.8 1.8v0.4a1.8 1.8 0 0 1-1.8 1.8h-3.4a1.8 1.8 0 0 1-1.8-1.8v-0.4a1.8 1.8 0 0 1 1.8-1.8z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M15.95 10.75h2.6a2.2 2.2 0 0 1 2.2 2.2v5.6a2.2 2.2 0 0 1-2.2 2.2h-2.6a2.2 2.2 0 0 1-2.2-2.2v-5.6a2.2 2.2 0 0 1 2.2-2.2z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M15.55 3.25h3.4a1.8 1.8 0 0 1 1.8 1.8v0.4a1.8 1.8 0 0 1-1.8 1.8h-3.4a1.8 1.8 0 0 1-1.8-1.8v-0.4a1.8 1.8 0 0 1 1.8-1.8z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:17.25px 5.25px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const metricIcon: IconDrawing = {
  name: "metric",
  paths: [
    { d: "M4.6 18.6a9.25 9.25 0 1 1 14.8 0", "stroke-width": "2.25" },
    {
      d: "M10.3 13.4a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 13.4px;transform:rotate(calc(var(--culmen-icon-play,0)*-14deg))",
    },
    {
      d: "M12 13.5l3.9-3.9",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 13.4px;transform:rotate(calc(var(--culmen-icon-play,0)*-14deg))",
    },
  ],
};
export const targetIcon: IconDrawing = {
  name: "target",
  paths: [
    {
      d: "M4.84 4.84C3.67 6.01 2.77 7.43 2.29 9.03C1.63 11.24 1.73 13.75 2.62 15.89C3.13 17.12 3.9 18.22 4.84 19.16C6.01 20.33 7.43 21.23 9.03 21.71C11.24 22.37 13.75 22.27 15.89 21.38C17.12 20.87 18.22 20.1 19.16 19.16C20.1 18.22 20.87 17.12 21.38 15.89C22.27 13.75 22.37 11.24 21.71 9.03C21.23 7.43 20.33 6.01 19.16 4.84C18.22 3.9 17.12 3.13 15.89 2.62C13.75 1.73 11.24 1.63 9.03 2.29C7.43 2.77 6.01 3.67 4.84 4.84zM8.74 8.74C9.17 8.31 9.67 7.96 10.23 7.73C10.5 7.61 10.79 7.53 11.08 7.47C11.23 7.44 11.38 7.42 11.53 7.41C11.76 7.39 12.04 7.42 12.27 7.34C12.8 7.15 12.96 6.44 12.56 6.04C12.24 5.73 11.78 5.8 11.37 5.84C9.33 6.03 7.49 7.29 6.52 9.09C5.66 10.68 5.57 12.71 6.27 14.38C6.96 16.04 8.45 17.42 10.18 17.93C12.37 18.59 14.76 17.99 16.38 16.38C17.24 15.51 17.85 14.44 18.07 13.23C18.16 12.8 18.28 12.25 18.16 11.81C18.02 11.23 17.27 11.02 16.84 11.44C16.56 11.73 16.63 12.09 16.59 12.47C16.56 12.77 16.51 13.07 16.42 13.35C16 14.79 14.79 16 13.35 16.42C11.25 17.05 8.96 16.1 7.92 14.17C6.96 12.4 7.33 10.15 8.74 8.74zM8.8 12C8.8 10.25 10.25 8.8 12 8.8C13.75 8.8 15.2 10.25 15.2 12C15.2 13.75 13.75 15.2 12 15.2C10.25 15.2 8.8 13.75 8.8 12z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const databaseIcon: IconDrawing = {
  name: "database",
  paths: [
    {
      d: "M3.13 6.2L3.13 17.8C3.16 18.23 3.14 18.35 3.3 18.75C3.74 19.88 4.89 20.53 5.94 20.97C7.57 21.65 9.36 21.9 11.11 21.96C12.7 22.02 14.31 21.96 15.88 21.71C17.44 21.47 19.35 21 20.32 19.63C20.82 18.92 20.76 18.63 20.88 17.8L20.88 6.2C20.84 5.77 20.86 5.65 20.7 5.25C20.26 4.12 19.11 3.47 18.06 3.03C16.16 2.23 14.04 2.03 12 2.03C9.96 2.03 7.84 2.23 5.94 3.03C4.89 3.47 3.74 4.12 3.3 5.25C3.14 5.65 3.16 5.77 3.13 6.2zM6.58 8.03C6.03 7.81 5.42 7.52 5.04 7.05C4.94 6.92 4.86 6.78 4.82 6.62C4.77 6.46 4.8 6.29 4.74 6.13C4.6 5.74 4.17 5.53 3.77 5.65C2.7 5.97 3.4 7.69 3.76 8.19C4.17 8.76 4.78 9.17 5.41 9.47C6.26 9.86 7.24 10.09 8.16 10.23C9.71 10.47 11.31 10.53 12.88 10.47C14.41 10.42 15.95 10.22 17.4 9.72C18.38 9.39 19.4 8.93 20.1 8.15C20.42 7.79 20.65 7.35 20.74 6.88C20.79 6.65 20.82 6.37 20.74 6.13C20.58 5.69 20.05 5.48 19.63 5.71C19.42 5.82 19.27 6.02 19.23 6.25C19.19 6.45 19.2 6.64 19.1 6.84C18.91 7.2 18.55 7.46 18.21 7.66C16.6 8.58 14.62 8.84 12.81 8.9C10.72 8.97 8.53 8.83 6.58 8.03zM8.77 13.13C10.27 13.45 11.84 13.48 13.37 13.38C13.88 13.35 14.4 13.3 14.9 13.2C15.23 13.14 15.53 13.06 15.86 13.08C16.97 13.13 17.92 14 18.06 15.11C18.16 15.95 17.79 16.81 17.09 17.3C16.45 17.76 15.58 17.82 14.82 17.92C13.69 18.06 12.54 18.09 11.39 18.07C10.48 18.05 9.57 17.99 8.67 17.85C8.24 17.78 7.77 17.72 7.35 17.55C6.77 17.3 6.3 16.82 6.08 16.23C5.72 15.3 6.01 14.23 6.78 13.6C7.34 13.14 8.07 12.99 8.77 13.13z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M8.25 15.4c1.1 0.25 2.35 0.35 3.75 0.35s2.65-0.1 3.75-0.35",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const percentIcon: IconDrawing = {
  name: "percent",
  paths: [
    { d: "M18.75 5.25L5.25 18.75", "stroke-width": "2.25" },
    {
      d: "M4.15 6.75a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
    {
      d: "M14.65 17.25a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const calculatorIcon: IconDrawing = {
  name: "calculator",
  paths: [
    {
      d: "M16 1.88L8 1.88C7.51 1.9 7.04 1.93 6.57 2.08C5.2 2.48 4.03 3.56 3.48 4.88C3.23 5.49 3.15 6.1 3.13 6.75L3.13 17.25C3.15 17.9 3.23 18.51 3.48 19.12C4.03 20.44 5.2 21.52 6.57 21.92C7.04 22.07 7.51 22.1 8 22.13L16 22.13C16.65 22.1 17.26 22.02 17.87 21.77C19.19 21.22 20.27 20.05 20.67 18.68C20.82 18.21 20.85 17.74 20.88 17.25L20.88 6.75C20.85 6.26 20.82 5.79 20.67 5.32C20.27 3.95 19.19 2.78 17.87 2.23C17.26 1.98 16.65 1.9 16 1.88zM15.4 4.8L8.6 4.8C7.94 4.84 7.29 4.91 6.8 5.4C6.29 5.91 6.2 6.65 6.2 7.33C6.2 8 6.31 8.71 6.8 9.2C7.29 9.69 7.94 9.76 8.6 9.8L15.4 9.8C16.44 9.75 17.39 9.14 17.7 8.1C18.04 6.96 17.6 5.65 16.53 5.07C16.17 4.88 15.8 4.82 15.4 4.8zM8.26 11.46C7.83 11.46 7.47 11.8 7.46 12.23C7.45 12.67 7.82 13.04 8.26 13.04C8.69 13.03 9.05 12.68 9.05 12.25C9.05 11.82 8.69 11.47 8.26 11.46zM12.01 11.46C11.58 11.46 11.22 11.8 11.21 12.23C11.2 12.67 11.57 13.04 12.01 13.04C12.44 13.03 12.8 12.68 12.8 12.25C12.8 11.82 12.44 11.47 12.01 11.46zM16.54 16.75L16.54 12.25C16.53 11.82 16.19 11.46 15.75 11.46C15.31 11.46 14.97 11.82 14.96 12.25L14.96 16.75C14.97 17.18 15.31 17.54 15.75 17.54C16.19 17.54 16.53 17.18 16.54 16.75zM8.26 15.96C7.83 15.96 7.47 16.3 7.46 16.73C7.45 17.17 7.82 17.54 8.26 17.54C8.69 17.53 9.05 17.18 9.05 16.75C9.05 16.32 8.69 15.97 8.26 15.96zM12.01 15.96C11.58 15.96 11.22 16.3 11.21 16.73C11.2 17.17 11.57 17.54 12.01 17.54C12.44 17.53 12.8 17.18 12.8 16.75C12.8 16.32 12.44 15.97 12.01 15.96z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M8.6 6h6.8a1.2 1.2 0 0 1 1.2 1.2v0.2a1.2 1.2 0 0 1-1.2 1.2h-6.8a1.2 1.2 0 0 1-1.2-1.2v-0.2a1.2 1.2 0 0 1 1.2-1.2z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 7.3px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const numberIcon: IconDrawing = {
  name: "number",
  paths: [
    {
      d: "M17.25 3.63L6.75 3.63C6.26 3.65 5.79 3.68 5.32 3.83C3.95 4.23 2.78 5.31 2.23 6.63C1.98 7.24 1.9 7.85 1.88 8.5L1.88 15.5C1.9 16.15 1.98 16.76 2.23 17.37C2.78 18.69 3.95 19.77 5.32 20.17C5.79 20.32 6.26 20.35 6.75 20.38L17.25 20.38C17.74 20.35 18.21 20.32 18.68 20.17C20.05 19.77 21.22 18.69 21.77 17.37C22.02 16.76 22.1 16.15 22.13 15.5L22.13 8.5C22.1 8.01 22.07 7.54 21.92 7.07C21.52 5.7 20.44 4.53 19.12 3.98C18.51 3.73 17.9 3.65 17.25 3.63zM6.58 12.19C5.66 12 4.92 11.29 4.72 10.38C4.53 9.46 4.92 8.51 5.69 7.98L7.59 6.68C8.75 5.9 10.35 6.32 10.98 7.56C11.6 6.85 12.43 6.3 13.35 6.07C14.82 5.71 16.54 6.29 17.53 7.44C18.51 8.58 18.83 10.35 18.27 11.75C18.04 12.32 17.66 12.78 17.27 13.24C18.31 13.67 18.92 14.8 18.67 15.91C18.43 16.96 17.48 17.72 16.4 17.73L12.3 17.73C11.65 17.72 11.04 17.46 10.6 16.99C9.95 17.67 8.94 17.91 8.06 17.57C7.17 17.23 6.58 16.35 6.58 15.4L6.58 12.19zM11.23 12.21L11.23 13.1L11.79 12.44C11.59 12.39 11.41 12.31 11.23 12.21z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M7 9.9L8.9 8.6v6.8M12.4 10.2a1.9 1.9 0 1 1 3.3 1.3l-3.4 3.9h4.1",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const textFieldIcon: IconDrawing = {
  name: "text-field",
  paths: [
    {
      d: "M12.5 7H6a3.25 3.25 0 0 0-3.25 3.25v3.5A3.25 3.25 0 0 0 6 17h6.5M20 7.2a3.25 3.25 0 0 1 1.25 2.6v4.4A3.25 3.25 0 0 1 20 16.8M7 12h3.5",
      "stroke-width": "2.25",
    },
    {
      d: "M16.25 4.5v15M14 3.75c1.2 0 2.25 0.3 2.25 1.5 0-1.2 1.05-1.5 2.25-1.5M14 20.25c1.2 0 2.25-0.3 2.25-1.5 0 1.2 1.05 1.5 2.25 1.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:16.25px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0),calc(1 + var(--culmen-icon-play,0)*-0.85))",
    },
  ],
};
export const dateFieldIcon: IconDrawing = {
  name: "date-field",
  paths: [
    {
      d: "M7.88 3L7.88 3.88L10.63 3.88L10.63 3C10.63 2.39 11.13 1.88 11.75 1.88C12.37 1.88 12.87 2.39 12.88 3L12.88 3.88C13.31 3.93 13.68 4.23 13.82 4.65C13.46 5.04 13.24 5.51 13.18 6.04L12.88 6.12C12.88 6.77 12.48 7.36 11.78 7.37C11.06 7.39 10.63 6.79 10.63 6.13L7.88 6.13C7.88 6.75 7.5 7.32 6.83 7.37C6.11 7.43 5.63 6.82 5.63 6.14C5.12 6.23 4.65 6.35 4.31 6.76C3.96 7.19 3.91 7.72 3.88 8.25L3.88 16.75C3.91 17.33 3.97 17.91 4.41 18.34C4.84 18.78 5.42 18.84 6 18.88L12.75 18.88C12.9 18.88 13.04 18.91 13.18 18.96C13.24 19.49 13.46 19.96 13.82 20.35C13.66 20.81 13.23 21.12 12.75 21.13L6 21.13C5.56 21.11 5.14 21.07 4.72 20.94C3.49 20.58 2.43 19.61 1.95 18.43C1.72 17.89 1.65 17.33 1.63 16.75L1.63 8.25C1.65 7.67 1.72 7.11 1.95 6.57C2.41 5.46 3.37 4.53 4.51 4.12C4.87 3.99 5.24 3.94 5.63 3.89L5.63 3C5.63 2.39 6.13 1.88 6.75 1.88C7.37 1.88 7.87 2.39 7.88 3zM6.5 9.38L12 9.38C12.61 9.38 13.13 9.88 13.13 10.5C13.13 11.12 12.61 11.62 12 11.63L6.5 11.63C5.89 11.62 5.38 11.12 5.38 10.5C5.38 9.88 5.89 9.38 6.5 9.38z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M17.75 7v11M15.5 6.25c1.2 0 2.25 0.3 2.25 1.5 0-1.2 1.05-1.5 2.25-1.5M15.5 18.75c1.2 0 2.25-0.3 2.25-1.5 0 1.2 1.05 1.5 2.25 1.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:17.75px 12.5px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0),calc(1 + var(--culmen-icon-play,0)*-0.85))",
    },
  ],
};
export const jsonIcon: IconDrawing = {
  name: "json",
  paths: [
    {
      d: "M8.5 3.75H8A2.75 2.75 0 0 0 5.25 6.5v2.75A2.75 2.75 0 0 1 3 12a2.75 2.75 0 0 1 2.25 2.75v2.75A2.75 2.75 0 0 0 8 20.25h0.5M15.5 3.75h0.5a2.75 2.75 0 0 1 2.75 2.75v2.75A2.75 2.75 0 0 0 21 12a2.75 2.75 0 0 0-2.25 2.75v2.75A2.75 2.75 0 0 1 16 20.25h-0.5",
      "stroke-width": "2.25",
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
};
export const imageIcon: IconDrawing = {
  name: "image",
  paths: [
    {
      d: "M17.25 2.88L6.75 2.88C6.26 2.9 5.79 2.93 5.32 3.08C3.95 3.48 2.78 4.56 2.23 5.88C1.98 6.49 1.9 7.1 1.88 7.75L1.88 16.25C1.9 16.9 1.98 17.51 2.23 18.12C2.78 19.44 3.95 20.52 5.32 20.92C5.79 21.07 6.26 21.1 6.75 21.13L17.25 21.13C17.9 21.1 18.51 21.02 19.12 20.77C20.44 20.22 21.52 19.05 21.92 17.68C22.07 17.21 22.1 16.74 22.13 16.25L22.13 7.75C22.1 7.26 22.07 6.79 21.92 6.32C21.52 4.95 20.44 3.78 19.12 3.23C18.51 2.98 17.9 2.9 17.25 2.88zM12.8 8.9C12.8 10.6 14.2 12 15.9 12C17.6 12 19 10.6 19 8.9C19 8.07 18.83 7.18 18.23 6.58C17.62 5.97 16.73 5.8 15.9 5.8C14.2 5.81 12.8 7.2 12.8 8.9zM7.84 12.84L4.84 15.84C4.55 16.15 4.53 16.65 4.84 16.96C5.15 17.27 5.65 17.25 5.96 16.96L8.96 13.96C9.63 13.34 10.57 13.34 11.24 13.96L15.44 18.16C15.75 18.45 16.25 18.47 16.56 18.16C16.87 17.85 16.85 17.35 16.56 17.04L12.36 12.84C12.04 12.56 11.72 12.31 11.33 12.14C10.47 11.78 9.42 11.83 8.6 12.27C8.31 12.43 8.08 12.63 7.84 12.84z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M14 8.9a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 1 0-3.8 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
    },
  ],
};
export const cameraIcon: IconDrawing = {
  name: "camera",
  paths: [
    {
      d: "M7.1 6.13L6 6.13C5.45 6.15 4.93 6.21 4.42 6.43C3.3 6.89 2.39 7.88 2.04 9.04C1.93 9.44 1.89 9.83 1.88 10.25L1.88 16.75C1.89 17.17 1.93 17.56 2.04 17.96C2.39 19.12 3.3 20.11 4.42 20.57C4.93 20.79 5.45 20.85 6 20.88L18 20.88C18.42 20.86 18.81 20.82 19.21 20.71C20.37 20.36 21.36 19.45 21.82 18.33C22.04 17.82 22.1 17.3 22.13 16.75L22.13 10.25C22.1 9.7 22.04 9.18 21.82 8.67C21.36 7.55 20.37 6.64 19.21 6.29C18.81 6.18 18.42 6.14 18 6.13L16.9 6.13C16.47 6.1 16.19 5.94 15.94 5.59L15.19 4.39C14.91 3.98 14.61 3.62 14.16 3.37C13.72 3.12 13.25 3.05 12.75 3.03L11.25 3.03C10.75 3.05 10.28 3.12 9.84 3.37C9.39 3.61 9.09 3.98 8.81 4.39L8.06 5.59C7.81 5.94 7.52 6.1 7.1 6.13zM7.7 13.2C7.7 10.85 9.65 8.9 12 8.9C14.35 8.9 16.3 10.85 16.3 13.2C16.3 15.55 14.35 17.5 12 17.5C9.65 17.5 7.7 15.55 7.7 13.2z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M8.9 13.2a3.1 3.1 0 1 0 6.2 0 3.1 3.1 0 1 0-6.2 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 13.2px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const videoIcon: IconDrawing = {
  name: "video",
  paths: [
    {
      d: "M17.25 3.63L6.75 3.63C6.26 3.65 5.79 3.68 5.32 3.83C3.95 4.23 2.78 5.31 2.23 6.63C1.98 7.24 1.9 7.85 1.88 8.5L1.88 15.5C1.9 16.15 1.98 16.76 2.23 17.37C2.78 18.69 3.95 19.77 5.32 20.17C5.79 20.32 6.26 20.35 6.75 20.38L17.25 20.38C17.74 20.35 18.21 20.32 18.68 20.17C20.05 19.77 21.22 18.69 21.77 17.37C22.02 16.76 22.1 16.15 22.13 15.5L22.13 8.5C22.1 8.01 22.07 7.54 21.92 7.07C21.52 5.7 20.44 4.53 19.12 3.98C18.51 3.73 17.9 3.65 17.25 3.63zM8.8 9.4C8.82 9.02 8.87 8.68 9.06 8.35C9.43 7.73 10.19 7.31 10.91 7.33C11.29 7.34 11.61 7.49 11.94 7.67L16.04 10.26C16.33 10.47 16.58 10.68 16.76 11C17.13 11.67 17.08 12.6 16.62 13.21C16.46 13.43 16.26 13.58 16.04 13.73L11.94 16.34C11.61 16.52 11.29 16.66 10.9 16.67C10.19 16.69 9.43 16.27 9.06 15.65C8.87 15.32 8.82 14.97 8.8 14.6L8.8 9.4z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M10 9.4v5.2a0.85 0.85 0 0 0 1.3 0.72l4.1-2.6a0.85 0.85 0 0 0 0-1.44l-4.1-2.6a0.85 0.85 0 0 0-1.3 0.72z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12.4px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const videoOffIcon: IconDrawing = {
  name: "video-off",
  paths: [
    {
      d: "M2.61 5.9C2.13 6.72 1.91 7.55 1.88 8.5L1.88 15.5C1.9 16.15 1.98 16.76 2.23 17.37C2.78 18.69 3.95 19.77 5.32 20.17C5.79 20.32 6.26 20.35 6.75 20.38L17.09 20.38L2.61 5.9zM21.39 18.1C21.87 17.28 22.09 16.45 22.13 15.5L22.13 8.5C22.1 8.01 22.07 7.54 21.92 7.07C21.52 5.7 20.44 4.53 19.12 3.98C18.51 3.73 17.9 3.65 17.25 3.63L6.91 3.63L21.39 18.1z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M3.5 3.5l17 17",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const microphoneIcon: IconDrawing = {
  name: "microphone",
  paths: [
    {
      d: "M12 2.75h0a3.5 3.5 0 0 1 3.5 3.5v4.5a3.5 3.5 0 0 1-3.5 3.5h0a3.5 3.5 0 0 1-3.5-3.5v-4.5a3.5 3.5 0 0 1 3.5-3.5z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M4.75 11a7.25 7.25 0 0 0 14.5 0M12 18.4v2.6",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
    },
  ],
};
export const microphoneOffIcon: IconDrawing = {
  name: "microphone-off",
  paths: [
    {
      d: "M7.63 10.92C7.67 11.47 7.75 11.99 7.98 12.5C8.46 13.62 9.46 14.54 10.62 14.92C11.02 15.05 11.42 15.09 11.83 15.12L7.63 10.92zM15.95 12.66C16.23 12.04 16.36 11.43 16.38 10.75L16.38 6.25C16.36 5.81 16.32 5.39 16.19 4.97C15.83 3.74 14.86 2.68 13.68 2.2C12.5 1.71 11.07 1.77 9.94 2.38C9.02 2.87 8.33 3.68 7.92 4.63L15.95 12.66z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M13.63 16.92C12.32 17.24 10.91 17.2 9.65 16.68C8.53 16.21 7.56 15.38 6.88 14.39C6.55 13.9 6.3 13.36 6.13 12.8C6.01 12.41 5.94 12.02 5.9 11.62C5.87 11.28 5.93 10.9 5.79 10.57C5.49 9.85 4.54 9.65 3.97 10.19C3.51 10.62 3.61 11.27 3.66 11.85C3.69 12.13 3.73 12.4 3.78 12.67C4.26 15.18 6.02 17.41 8.3 18.54C9.12 18.95 9.97 19.16 10.88 19.31L10.88 21C10.88 21.61 11.38 22.13 12 22.13C12.62 22.13 13.12 21.61 13.13 21L13.13 19.31C13.92 19.2 14.66 18.99 15.4 18.68L13.63 16.92zM18.96 15.68C19.63 14.62 20.11 13.52 20.29 12.28C20.36 11.8 20.46 11.24 20.35 10.75C20.16 9.93 19.12 9.6 18.49 10.17C18.01 10.6 18.15 11.23 18.08 11.82C17.98 12.62 17.71 13.34 17.33 14.04L18.96 15.68z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M3.5 3.5l17 17",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const volumeIcon: IconDrawing = {
  name: "volume",
  paths: [
    {
      d: "M3 10.5A1.75 1.75 0 0 1 4.75 8.75h2.1L11 5.2a0.95 0.95 0 0 1 1.55 0.75v12.1a0.95 0.95 0 0 1-1.55 0.75l-4.15-3.55h-2.1A1.75 1.75 0 0 1 3 13.5z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M16 9a4.6 4.6 0 0 1 0 6M19 6.25a8.4 8.4 0 0 1 0 11.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const volumeOffIcon: IconDrawing = {
  name: "volume-off",
  paths: [
    {
      d: "M3 10.5A1.75 1.75 0 0 1 4.75 8.75h2.1L11 5.2a0.95 0.95 0 0 1 1.55 0.75v12.1a0.95 0.95 0 0 1-1.55 0.75l-4.15-3.55h-2.1A1.75 1.75 0 0 1 3 13.5z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M16 9.5l5 5M21 9.5l-5 5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:18.5px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const headphonesIcon: IconDrawing = {
  name: "headphones",
  paths: [
    { d: "M3.75 14.5V12a8.25 8.25 0 0 1 16.5 0v2.5", "stroke-width": "2.25" },
    {
      d: "M5.35 13.4h0.4a1.75 1.75 0 0 1 1.75 1.75v3.1a1.75 1.75 0 0 1-1.75 1.75h-0.4a1.75 1.75 0 0 1-1.75-1.75v-3.1a1.75 1.75 0 0 1 1.75-1.75z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 16px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
    {
      d: "M18.25 13.4h0.4a1.75 1.75 0 0 1 1.75 1.75v3.1a1.75 1.75 0 0 1-1.75 1.75h-0.4a1.75 1.75 0 0 1-1.75-1.75v-3.1a1.75 1.75 0 0 1 1.75-1.75z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 16px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const musicIcon: IconDrawing = {
  name: "music",
  paths: [
    {
      d: "M9.25 17.4V6.6a1.75 1.75 0 0 1 1.35-1.7l7.4-1.75a1 1 0 0 1 1.25 1V15",
      "stroke-width": "2.25",
    },
    {
      d: "M3.5 17.6a2.9 2.9 0 1 0 5.8 0 2.9 2.9 0 1 0-5.8 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
    },
    {
      d: "M13.5 15.4a2.9 2.9 0 1 0 5.8 0 2.9 2.9 0 1 0-5.8 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
    },
  ],
};
export const movieIcon: IconDrawing = {
  name: "movie",
  paths: [
    {
      d: "M17.25 2.88L6.75 2.88C6.26 2.9 5.79 2.93 5.32 3.08C3.95 3.48 2.78 4.56 2.23 5.88C1.98 6.49 1.9 7.1 1.88 7.75L1.88 16.25C1.9 16.9 1.98 17.51 2.23 18.12C2.78 19.44 3.95 20.52 5.32 20.92C5.79 21.07 6.26 21.1 6.75 21.13L17.25 21.13C17.9 21.1 18.51 21.02 19.12 20.77C20.44 20.22 21.52 19.05 21.92 17.68C22.07 17.21 22.1 16.74 22.13 16.25L22.13 7.75C22.1 7.26 22.07 6.79 21.92 6.32C21.52 4.95 20.44 3.78 19.12 3.23C18.51 2.98 17.9 2.9 17.25 2.88zM8.29 20.25L8.29 3.75C8.28 3.32 7.94 2.96 7.5 2.96C7.06 2.96 6.72 3.32 6.71 3.75L6.71 8.46L2.75 8.46C2.32 8.47 1.96 8.81 1.96 9.25C1.96 9.69 2.32 10.03 2.75 10.04L6.71 10.04L6.71 13.96L2.75 13.96C2.32 13.97 1.96 14.31 1.96 14.75C1.96 15.19 2.32 15.53 2.75 15.54L6.71 15.54L6.71 20.25C6.72 20.68 7.06 21.04 7.5 21.04C7.94 21.04 8.28 20.68 8.29 20.25zM9.93 9.25C9.96 7.45 11.92 6.35 13.46 7.27L17.96 10.02C19.4 10.95 19.44 13.07 17.96 13.98L13.46 16.73C11.91 17.65 9.94 16.54 9.93 14.75L9.93 9.25z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M12.25 9.25v5.5l4.5-2.75z",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:14px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const playIcon: IconDrawing = {
  name: "play",
  paths: [
    {
      d: "M5.9 6.49A1.6 1.6 0 0 1 8.35 5.13L17.17 10.64A1.6 1.6 0 0 1 17.17 13.36L8.35 18.87A1.6 1.6 0 0 1 5.9 17.51z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:11px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const pauseIcon: IconDrawing = {
  name: "pause",
  paths: [
    {
      d: "M7 4h1a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-12a2 2 0 0 1 2-2z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
    {
      d: "M16 4h1a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-12a2 2 0 0 1 2-2z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const stopIcon: IconDrawing = {
  name: "stop",
  paths: [
    {
      d: "M8 4.5h8a3.5 3.5 0 0 1 3.5 3.5v8a3.5 3.5 0 0 1-3.5 3.5h-8a3.5 3.5 0 0 1-3.5-3.5v-8a3.5 3.5 0 0 1 3.5-3.5z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const recordIcon: IconDrawing = {
  name: "record",
  paths: [
    {
      d: "M4.84 4.84C3.67 6.01 2.77 7.43 2.29 9.03C1.63 11.24 1.73 13.75 2.62 15.89C3.13 17.12 3.9 18.22 4.84 19.16C6.01 20.33 7.43 21.23 9.03 21.71C11.24 22.37 13.75 22.27 15.89 21.38C17.12 20.87 18.22 20.1 19.16 19.16C20.1 18.22 20.87 17.12 21.38 15.89C22.27 13.75 22.37 11.24 21.71 9.03C21.23 7.43 20.33 6.01 19.16 4.84C18.22 3.9 17.12 3.13 15.89 2.62C13.75 1.73 11.24 1.63 9.03 2.29C7.43 2.77 6.01 3.67 4.84 4.84zM6.2 12C6.2 11.05 6.41 10.11 6.86 9.27C7.88 7.39 9.86 6.2 12 6.2C14.14 6.2 16.12 7.39 17.14 9.27C17.59 10.11 17.8 11.05 17.8 12C17.8 12.95 17.59 13.89 17.14 14.73C16.12 16.62 14.14 17.8 12 17.8C9.86 17.8 7.88 16.62 6.86 14.73C6.41 13.89 6.2 12.95 6.2 12z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M7.4 12a4.6 4.6 0 1 0 9.2 0 4.6 4.6 0 1 0 -9.2 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const skipNextIcon: IconDrawing = {
  name: "skip-next",
  paths: [
    { d: "M19.25 5.25v13.5", "stroke-width": "2.25" },
    {
      d: "M4.5 7.99A1.6 1.6 0 0 1 6.95 6.63L13.37 10.64A1.6 1.6 0 0 1 13.37 13.36L6.95 17.37A1.6 1.6 0 0 1 4.5 16.01z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    },
  ],
};
export const skipPreviousIcon: IconDrawing = {
  name: "skip-previous",
  paths: [
    { d: "M4.75 5.25v13.5", "stroke-width": "2.25" },
    {
      d: "M17.05 6.64A1.6 1.6 0 0 1 19.5 7.99L19.5 16.01A1.6 1.6 0 0 1 17.05 17.36L10.66 13.36A1.6 1.6 0 0 1 10.66 10.64z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:14px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const fastForwardIcon: IconDrawing = {
  name: "fast-forward",
  paths: [
    {
      d: "M11.2 14.17L5.71 17.79C5.33 18.01 4.96 18.19 4.51 18.21C3.68 18.25 2.77 17.76 2.34 17.04C2.11 16.66 2.05 16.25 2.03 15.81L2.03 8.19C2.05 7.75 2.11 7.34 2.34 6.96C2.77 6.24 3.68 5.75 4.51 5.79C4.96 5.81 5.33 5.99 5.71 6.21L11.2 9.83L11.2 14.17z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M12.4 8.19A1.5 1.5 0 0 1 14.73 6.94L20.5 10.75A1.5 1.5 0 0 1 20.5 13.25L14.73 17.06A1.5 1.5 0 0 1 12.4 15.81z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    },
  ],
};
export const rewindIcon: IconDrawing = {
  name: "rewind",
  paths: [
    {
      d: "M12.8 14.17L12.8 9.83L18.29 6.21C18.67 5.99 19.04 5.81 19.49 5.79C20.32 5.75 21.23 6.24 21.66 6.96C21.89 7.34 21.95 7.75 21.98 8.19L21.98 15.81C21.95 16.25 21.89 16.66 21.66 17.04C21.23 17.76 20.32 18.25 19.49 18.21C19.04 18.19 18.67 18.01 18.29 17.79L12.8 14.17z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M11.6 15.81A1.5 1.5 0 0 1 9.27 17.06L3.5 13.25A1.5 1.5 0 0 1 3.5 10.75L9.27 6.94A1.5 1.5 0 0 1 11.6 8.19z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:7px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const repeatIcon: IconDrawing = {
  name: "repeat",
  paths: [
    { d: "M20.5 12.5v1a4 4 0 0 1-4 4H4M7.5 14l-3.5 3.5L7.5 21", "stroke-width": "2.25" },
    {
      d: "M3.5 11.5v-1a4 4 0 0 1 4-4H20M16.5 3l3.5 3.5L16.5 10",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    },
  ],
};
export const shuffleIcon: IconDrawing = {
  name: "shuffle",
  paths: [
    {
      d: "M10.96 9.02L10.42 8.26C9.81 7.46 9.16 6.76 8.26 6.29C7.35 5.81 6.41 5.68 5.4 5.63L3 5.63C2.39 5.63 1.88 6.13 1.88 6.75C1.88 7.37 2.39 7.87 3 7.88L5.4 7.88C6.04 7.91 6.63 7.99 7.2 8.29C7.78 8.59 8.18 9.04 8.58 9.54L9.58 10.96L10.96 9.02zM12.44 14.98L12.98 15.75C13.45 16.35 13.91 16.9 14.54 17.35C15.56 18.07 16.79 18.38 18.03 18.38L16.95 19.45C16.53 19.89 16.52 20.61 16.95 21.05C17.39 21.48 18.11 21.47 18.55 21.05L21.55 18.05C21.98 17.59 21.98 16.91 21.55 16.45L18.55 13.45C18.12 13.04 17.44 13.02 16.99 13.42C16.52 13.85 16.52 14.59 16.95 15.05L18.03 16.13C17.24 16.13 16.46 15.93 15.81 15.47C15.41 15.19 15.12 14.83 14.82 14.45L13.82 13.04L12.44 14.98z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M3 17.25h2.4a5 5 0 0 0 4.1-2.15l4.4-6.2A5 5 0 0 1 18 6.75h2.75M17.75 3.75l3 3-3 3",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const captionIcon: IconDrawing = {
  name: "caption",
  paths: [
    {
      d: "M17.25 2.88L6.75 2.88C6.26 2.9 5.79 2.93 5.32 3.08C3.95 3.48 2.78 4.56 2.23 5.88C1.98 6.49 1.9 7.1 1.88 7.75L1.88 16.25C1.9 16.9 1.98 17.51 2.23 18.12C2.78 19.44 3.95 20.52 5.32 20.92C5.79 21.07 6.26 21.1 6.75 21.13L17.25 21.13C17.9 21.1 18.51 21.02 19.12 20.77C20.44 20.22 21.52 19.05 21.92 17.68C22.07 17.21 22.1 16.74 22.13 16.25L22.13 7.75C22.1 7.26 22.07 6.79 21.92 6.32C21.52 4.95 20.44 3.78 19.12 3.23C18.51 2.98 17.9 2.9 17.25 2.88zM10.75 9.68L6.5 9.68C5.52 9.68 4.62 10.31 4.3 11.24C3.97 12.2 4.32 13.27 5.13 13.88C4.32 14.48 3.97 15.55 4.3 16.51C4.62 17.44 5.52 18.07 6.5 18.08L8.75 18.08C9.36 18.07 9.93 17.83 10.38 17.41C10.82 17.83 11.39 18.07 12 18.08L17.5 18.08C18.48 18.07 19.38 17.44 19.7 16.51C20.03 15.55 19.68 14.48 18.87 13.88C19.68 13.27 20.03 12.2 19.7 11.24C19.38 10.31 18.48 9.68 17.5 9.68L14 9.68C13.39 9.68 12.82 9.92 12.38 10.34C11.93 9.92 11.36 9.68 10.75 9.68z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M6.5 12h4.25M14 12h3.5M6.5 15.75h2.25M12 15.75h5.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const screenShareIcon: IconDrawing = {
  name: "screen-share",
  paths: [
    {
      d: "M17.5 2.63L6.5 2.63C5.88 2.65 5.3 2.73 4.72 2.96C3.48 3.48 2.45 4.6 2.07 5.89C1.93 6.34 1.9 6.78 1.88 7.25L1.88 13C1.9 13.47 1.93 13.91 2.07 14.36C2.45 15.65 3.48 16.77 4.72 17.29C5.3 17.52 5.88 17.6 6.5 17.63L17.5 17.63C18.12 17.6 18.7 17.52 19.28 17.29C20.52 16.77 21.55 15.65 21.93 14.36C22.07 13.91 22.1 13.47 22.13 13L22.13 7.25C22.1 6.63 22.02 6.05 21.79 5.47C21.27 4.23 20.15 3.2 18.86 2.82C18.41 2.68 17.97 2.65 17.5 2.63zM10.36 5.36L7.76 7.96C7.06 8.67 6.87 9.75 7.32 10.65C7.76 11.52 8.71 12.01 9.68 11.91L9.68 13.1C9.68 14.37 10.73 15.43 12 15.43C13.27 15.43 14.32 14.37 14.33 13.1L14.33 11.91C15.29 12.01 16.24 11.52 16.68 10.65C17.13 9.75 16.94 8.67 16.24 7.96L13.64 5.36C12.73 4.46 11.27 4.46 10.36 5.36z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    { d: "M8 20.5h8", "stroke-width": "2.25" },
    {
      d: "M12 13.1V7.2M9.4 9.6L12 7l2.6 2.6",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
    },
  ],
};
export const desktopIcon: IconDrawing = {
  name: "desktop",
  paths: [
    {
      d: "M6.5 3.5h11a3.75 3.75 0 0 1 3.75 3.75v5.75a3.75 3.75 0 0 1-3.75 3.75h-11a3.75 3.75 0 0 1-3.75-3.75v-5.75a3.75 3.75 0 0 1 3.75-3.75z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M8 20.5h8",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const mobileIcon: IconDrawing = {
  name: "mobile",
  paths: [
    {
      d: "M14.5 1.88L9.5 1.88C9.06 1.89 8.64 1.93 8.22 2.06C6.99 2.42 5.93 3.39 5.45 4.57C5.22 5.11 5.15 5.67 5.13 6.25L5.13 17.75C5.15 18.33 5.22 18.89 5.45 19.43C5.93 20.61 6.99 21.58 8.22 21.94C8.64 22.07 9.06 22.11 9.5 22.13L14.5 22.13C14.94 22.11 15.36 22.07 15.78 21.94C17.01 21.58 18.07 20.61 18.55 19.43C18.78 18.89 18.85 18.33 18.88 17.75L18.88 6.25C18.86 5.81 18.82 5.39 18.69 4.97C18.33 3.74 17.36 2.68 16.18 2.2C15.64 1.97 15.08 1.9 14.5 1.88zM13.25 14.93L10.75 14.93C9.48 14.93 8.43 15.98 8.43 17.25C8.43 18.52 9.48 19.57 10.75 19.58L13.25 19.58C14.52 19.57 15.58 18.52 15.58 17.25C15.58 15.98 14.52 14.93 13.25 14.93z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M10.75 17.25h2.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const tabletIcon: IconDrawing = {
  name: "tablet",
  paths: [
    {
      d: "M16.5 1.88L7.5 1.88C6.88 1.9 6.3 1.98 5.72 2.21C4.48 2.73 3.45 3.85 3.07 5.14C2.93 5.59 2.9 6.03 2.88 6.5L2.88 17.5C2.9 17.97 2.93 18.41 3.07 18.86C3.45 20.15 4.48 21.27 5.72 21.79C6.3 22.02 6.88 22.1 7.5 22.13L16.5 22.13C17.12 22.1 17.7 22.02 18.28 21.79C19.52 21.27 20.55 20.15 20.93 18.86C21.07 18.41 21.1 17.97 21.13 17.5L21.13 6.5C21.1 5.88 21.02 5.3 20.79 4.72C20.27 3.48 19.15 2.45 17.86 2.07C17.41 1.93 16.97 1.9 16.5 1.88zM14 14.93L10 14.93C8.73 14.93 7.68 15.98 7.68 17.25C7.68 18.52 8.73 19.57 10 19.58L14 19.58C15.27 19.57 16.33 18.52 16.33 17.25C16.33 15.98 15.27 14.93 14 14.93z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M10 17.25h4",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const keyboardIcon: IconDrawing = {
  name: "keyboard",
  paths: [
    {
      d: "M17.5 4.63L6.5 4.63C5.88 4.65 5.3 4.73 4.72 4.96C3.48 5.48 2.45 6.6 2.07 7.89C1.93 8.34 1.9 8.78 1.88 9.25L1.88 14.75C1.9 15.22 1.93 15.66 2.07 16.11C2.45 17.4 3.48 18.52 4.72 19.04C5.3 19.27 5.88 19.35 6.5 19.38L17.5 19.38C18.12 19.35 18.7 19.27 19.28 19.04C20.52 18.52 21.55 17.4 21.93 16.11C22.07 15.66 22.1 15.22 22.13 14.75L22.13 9.25C22.1 8.63 22.02 8.05 21.79 7.47C21.27 6.23 20.15 5.2 18.86 4.82C18.41 4.68 17.97 4.65 17.5 4.63zM6.76 8.96C6.33 8.96 5.97 9.3 5.96 9.73C5.95 10.17 6.32 10.54 6.76 10.54C7.19 10.53 7.55 10.18 7.55 9.75C7.55 9.32 7.19 8.97 6.76 8.96zM10.26 8.96C9.83 8.96 9.47 9.3 9.46 9.73C9.45 10.17 9.82 10.54 10.26 10.54C10.69 10.53 11.05 10.18 11.05 9.75C11.05 9.32 10.69 8.97 10.26 8.96zM13.76 8.96C13.33 8.96 12.97 9.3 12.96 9.73C12.95 10.17 13.32 10.54 13.76 10.54C14.19 10.53 14.55 10.18 14.55 9.75C14.55 9.32 14.19 8.97 13.76 8.96zM17.26 8.96C16.83 8.96 16.47 9.3 16.46 9.73C16.45 10.17 16.82 10.54 17.26 10.54C17.69 10.53 18.05 10.18 18.05 9.75C18.05 9.32 17.69 8.97 17.26 8.96zM8 12.08L16 12.08C17.27 12.08 18.33 13.13 18.33 14.4C18.33 15.67 17.27 16.72 16 16.73L8 16.73C6.73 16.72 5.68 15.67 5.68 14.4C5.68 13.13 6.73 12.08 8 12.08z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M8 14.4h8",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const wifiIcon: IconDrawing = {
  name: "wifi",
  paths: [
    {
      d: "M2.75 9.75a13.2 13.2 0 0 1 18.5 0M6.1 13.4a8.4 8.4 0 0 1 11.8 0",
      "stroke-width": "2.25",
    },
    {
      d: "M10.25 18.25a1.75 1.75 0 1 0 3.5 0 1.75 1.75 0 1 0-3.5 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 18.25px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const wifiOffIcon: IconDrawing = {
  name: "wifi-off",
  paths: [
    {
      d: "M3.98 7.27C3.45 7.65 2.94 8.05 2.45 8.49C2.22 8.69 1.95 8.9 1.79 9.16C1.29 9.99 2.03 11.03 2.96 10.86C3.42 10.77 3.7 10.39 4.04 10.09C4.53 9.65 5.06 9.26 5.61 8.9L3.98 7.27zM7.61 10.9C6.98 11.24 6.4 11.63 5.85 12.1C5.62 12.3 5.35 12.51 5.17 12.77C4.64 13.55 5.29 14.6 6.2 14.52C6.75 14.47 7.06 14.02 7.45 13.7C8.02 13.23 8.64 12.88 9.31 12.6L7.61 10.9zM17.81 14.52L13.21 9.92C13.89 10.03 14.07 10.04 14.73 10.23C15.71 10.51 16.64 10.97 17.47 11.57C17.68 11.72 17.89 11.88 18.09 12.05C18.33 12.25 18.72 12.54 18.89 12.86C19.31 13.65 18.67 14.58 17.81 14.52zM10.47 7.18L8.53 5.24C11.04 4.68 13.67 4.69 16.16 5.42C17.92 5.94 19.55 6.82 20.97 7.99C21.53 8.45 22.53 9.06 22.36 9.96C22.22 10.66 21.45 11.06 20.8 10.78C20.35 10.58 19.82 9.95 19.56 9.74C18.66 9.01 17.66 8.4 16.58 7.96C14.65 7.17 12.53 6.95 10.47 7.18zM10.38 18.4C10.38 17.97 10.46 17.5 10.78 17.18C11.16 16.8 11.81 16.71 12.32 16.8C12.84 16.9 13.3 17.29 13.51 17.78C13.83 18.55 13.56 19.64 12.71 19.92C12.11 20.12 11.25 20.09 10.78 19.62C10.46 19.3 10.38 18.83 10.38 18.4zM12.63 18.4C12.62 18.23 12.59 18.06 12.47 17.93C12.25 17.71 11.75 17.71 11.53 17.93C11.29 18.17 11.33 18.61 11.56 18.84C11.73 19.02 12.01 19.08 12.24 18.98C12.47 18.89 12.63 18.65 12.63 18.4z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M3.5 3.5l17 17",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const powerIcon: IconDrawing = {
  name: "power",
  paths: [
    { d: "M7.2 5.7a8.4 8.4 0 1 0 9.6 0", "stroke-width": "2.25" },
    {
      d: "M12 2.75v8.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
    },
  ],
};
export const batteryIcon: IconDrawing = {
  name: "battery",
  paths: [
    {
      d: "M15 5.63L6.25 5.63C5.81 5.64 5.39 5.68 4.97 5.81C3.74 6.17 2.68 7.14 2.2 8.32C1.97 8.86 1.9 9.42 1.88 10L1.88 14C1.9 14.58 1.97 15.14 2.2 15.68C2.68 16.86 3.74 17.83 4.97 18.19C5.39 18.32 5.81 18.36 6.25 18.38L15 18.38C15.58 18.35 16.14 18.28 16.68 18.05C17.86 17.57 18.83 16.51 19.19 15.28C19.32 14.86 19.36 14.44 19.38 14L19.38 10C19.36 9.56 19.32 9.14 19.19 8.72C18.83 7.49 17.86 6.43 16.68 5.95C16.14 5.72 15.58 5.65 15 5.63zM7.05 8.3L10.45 8.3C11.13 8.35 11.81 8.41 12.33 8.93C12.84 9.44 12.9 10.12 12.95 10.8L12.95 13.2C12.9 13.88 12.84 14.56 12.33 15.08C11.81 15.59 11.13 15.65 10.45 15.7L7.05 15.7C6.37 15.65 5.69 15.59 5.18 15.08C4.66 14.56 4.6 13.88 4.55 13.2L4.55 10.8C4.56 10.47 4.6 10.15 4.73 9.84C5.13 8.88 6.04 8.35 7.05 8.3z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    { d: "M21.4 10.75v2.5", "stroke-width": "2.25" },
    {
      d: "M7.05 9.5h3.4a1.3 1.3 0 0 1 1.3 1.3v2.4a1.3 1.3 0 0 1-1.3 1.3h-3.4a1.3 1.3 0 0 1-1.3-1.3v-2.4a1.3 1.3 0 0 1 1.3-1.3z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    },
  ],
};
export const lockIcon: IconDrawing = {
  name: "lock",
  paths: [
    {
      d: "M16.75 9.38L7.25 9.38C6.81 9.39 6.39 9.43 5.97 9.56C4.74 9.92 3.68 10.89 3.2 12.07C2.97 12.61 2.9 13.17 2.88 13.75L2.88 17.5C2.9 18.08 2.97 18.64 3.2 19.18C3.68 20.36 4.74 21.33 5.97 21.69C6.39 21.82 6.81 21.86 7.25 21.88L16.75 21.88C17.19 21.86 17.61 21.82 18.03 21.69C19.26 21.33 20.32 20.36 20.8 19.18C21.03 18.64 21.1 18.08 21.13 17.5L21.13 13.75C21.1 13.17 21.03 12.61 20.8 12.07C20.32 10.89 19.26 9.92 18.03 9.56C17.61 9.43 17.19 9.39 16.75 9.38zM9.1 15.6C9.06 14.25 10.11 13 11.42 12.75C12.77 12.49 14.16 13.21 14.69 14.49C15.22 15.77 14.74 17.25 13.6 18.02C12.93 18.48 12.12 18.57 11.32 18.45C10.77 18.38 10.23 18.18 9.83 17.78C9.24 17.19 9.13 16.38 9.1 15.6z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    { d: "M7.75 10.25V7.2a4.25 4.25 0 0 1 8.5 0v3.05", "stroke-width": "2.25" },
    {
      d: "M10.3 15.6a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 15.6px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const unlockIcon: IconDrawing = {
  name: "unlock",
  paths: [
    {
      d: "M16.75 9.38L7.25 9.38C6.81 9.39 6.39 9.43 5.97 9.56C4.74 9.92 3.68 10.89 3.2 12.07C2.97 12.61 2.9 13.17 2.88 13.75L2.88 17.5C2.9 18.08 2.97 18.64 3.2 19.18C3.68 20.36 4.74 21.33 5.97 21.69C6.39 21.82 6.81 21.86 7.25 21.88L16.75 21.88C17.19 21.86 17.61 21.82 18.03 21.69C19.26 21.33 20.32 20.36 20.8 19.18C21.03 18.64 21.1 18.08 21.13 17.5L21.13 13.75C21.1 13.17 21.03 12.61 20.8 12.07C20.32 10.89 19.26 9.92 18.03 9.56C17.61 9.43 17.19 9.39 16.75 9.38zM9.1 15.6C9.06 14.25 10.11 13 11.42 12.75C12.77 12.49 14.16 13.21 14.69 14.49C15.22 15.77 14.74 17.25 13.6 18.02C12.93 18.48 12.12 18.57 11.32 18.45C10.77 18.38 10.23 18.18 9.83 17.78C9.24 17.19 9.13 16.38 9.1 15.6z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    { d: "M7.75 10.25V7.2a4.25 4.25 0 0 1 8.2-1.6", "stroke-width": "2.25" },
    {
      d: "M10.3 15.6a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 15.6px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const protectionIcon: IconDrawing = {
  name: "protection",
  paths: [
    {
      d: "M13.39 2.37C12.5 1.92 11.5 1.92 10.61 2.37L5.04 4.85C4.33 5.23 3.72 5.67 3.39 6.44C3.2 6.88 3.12 7.37 3.12 7.85C3.14 8.65 3.14 9.46 3.21 10.26C3.39 12.36 3.9 14.45 4.91 16.31C5.85 18.04 7.19 19.49 8.81 20.6C9.66 21.17 10.86 21.99 12 21.99C13.13 21.99 14.33 21.17 15.18 20.6C17.99 18.69 19.77 15.78 20.47 12.47C20.84 10.7 20.84 9.67 20.88 7.85C20.89 7.22 20.74 6.57 20.4 6.04C20.04 5.48 19.53 5.16 18.96 4.85L13.39 2.37zM14.22 5.29L16.14 6.15C16.66 6.39 17.07 6.81 17.25 7.36C17.43 7.95 17.36 8.81 17.34 9.34C17.25 11.29 16.8 13.26 15.74 14.93C15.55 15.23 15.33 15.52 15.11 15.79C14.76 16.22 14.36 16.7 13.83 16.92C13.05 17.26 12.03 16.91 11.57 16.2C11.38 15.9 11.33 15.57 11.3 15.22L11.3 7.2C11.31 6.14 12.15 5.21 13.22 5.12C13.57 5.09 13.89 5.18 14.22 5.29z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M12.5 7.2a0.9 0.9 0 0 1 1.25-0.8l1.9 0.85a0.9 0.9 0 0 1 0.5 0.75c0.1 3.4-0.9 6.1-2.6 7.7a0.65 0.65 0 0 1-1.05-0.5z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const keyIcon: IconDrawing = {
  name: "key",
  style: "transform-origin:8px 16px;transform:rotate(calc(var(--culmen-icon-play,0)*-14deg))",
  paths: [
    { d: "M11.2 12.8l8.8-8.8M16.6 7.4l3.1 3.1", "stroke-width": "2.25" },
    {
      d: "M3.5 16.1a4.4 4.4 0 1 0 8.8 0 4.4 4.4 0 1 0 -8.8 0z",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
    },
  ],
};
export const fingerprintIcon: IconDrawing = {
  name: "fingerprint",
  paths: [
    {
      d: "M3.68 6.96C4.33 6.11 4.53 5.77 5.33 5.05C6.82 3.69 8.7 2.88 10.71 2.67C12.36 2.49 14.09 2.63 15.66 3.21C17.17 3.77 18.48 4.73 19.53 5.94C20.05 6.53 20.89 7.37 20.35 8.21C20.01 8.72 19.31 8.88 18.79 8.55C18.41 8.3 18.1 7.73 17.86 7.45C17.45 6.97 16.98 6.54 16.46 6.17C14.4 4.72 11.51 4.46 9.16 5.32C7.98 5.76 6.96 6.5 6.14 7.45C5.75 7.9 5.46 8.59 4.8 8.71C3.88 8.87 3.06 7.76 3.68 6.96zM7.23 14.7L7.23 12.5C7.25 11.86 7.33 11.26 7.57 10.67C8.38 8.72 10.41 7.56 12.49 7.75C14.21 7.9 15.76 9.07 16.43 10.67C16.67 11.26 16.75 11.86 16.77 12.5L16.77 14.2C16.74 16 16.63 17.79 16.17 19.54C16.1 19.8 16.03 20.05 15.95 20.3C15.87 20.56 15.76 20.98 15.57 21.25C15.02 22.03 13.79 21.78 13.56 20.88C13.48 20.55 13.62 20.28 13.7 19.96C13.83 19.5 13.99 19.04 14.09 18.57C14.42 17.13 14.5 15.67 14.53 14.2L14.53 12.5C14.48 11.48 13.94 10.56 12.97 10.16C12.48 9.96 11.93 9.94 11.41 10.01C10.93 10.08 10.45 10.26 10.11 10.61C9.59 11.12 9.52 11.81 9.48 12.5L9.48 14.7C9.45 16.08 9.35 17.45 9.02 18.79C8.9 19.27 8.81 19.86 8.5 20.27C7.95 21.01 6.74 20.79 6.51 19.87C6.41 19.47 6.58 19.12 6.7 18.73C6.8 18.39 6.89 18.04 6.96 17.69C7.15 16.7 7.21 15.7 7.23 14.7zM21.42 11.52C21.51 13.03 21.5 14.53 21.27 16.03C21.23 16.27 21.19 16.51 21.15 16.75C21.09 17.02 21.05 17.43 20.9 17.72C20.68 18.13 20.22 18.38 19.75 18.32C19.09 18.23 18.67 17.58 18.8 16.94C19.03 15.88 19.19 14.82 19.22 13.73C19.24 13.28 19.24 12.83 19.22 12.38C19.21 12.12 19.14 11.73 19.19 11.44C19.26 10.96 19.63 10.57 20.11 10.49C20.74 10.38 21.38 10.86 21.42 11.52zM2.5 14.57C2.62 13.9 2.7 13.24 2.7 12.56C2.7 11.98 2.57 11.42 3.03 10.98C3.44 10.59 4.1 10.57 4.54 10.95C4.9 11.27 4.93 11.68 4.94 12.14C4.96 12.55 4.95 12.97 4.93 13.38C4.9 13.8 4.85 14.21 4.78 14.62C4.69 15.14 4.56 15.63 4.02 15.84C3.19 16.18 2.34 15.43 2.5 14.57z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M12 12.4v2.5c0 2.3-0.35 4.3-1.05 5.9",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const passwordIcon: IconDrawing = {
  name: "password",
  paths: [
    {
      d: "M17.5 5.13L6.5 5.13C5.88 5.15 5.3 5.23 4.72 5.46C3.48 5.98 2.45 7.1 2.07 8.39C1.93 8.84 1.9 9.28 1.88 9.75L1.88 14.25C1.9 14.72 1.93 15.16 2.07 15.61C2.45 16.9 3.48 18.02 4.72 18.54C5.3 18.77 5.88 18.85 6.5 18.88L17.5 18.88C18.12 18.85 18.7 18.77 19.28 18.54C20.52 18.02 21.55 16.9 21.93 15.61C22.07 15.16 22.1 14.72 22.13 14.25L22.13 9.75C22.1 9.13 22.02 8.55 21.79 7.97C21.27 6.73 20.15 5.7 18.86 5.32C18.41 5.18 17.97 5.15 17.5 5.13zM9.7 13.68C9.88 13.93 10.06 14.14 10.32 14.3C11.08 14.78 12.21 14.84 13.04 14.5C13.52 14.3 13.92 13.96 14.22 13.54C14.4 13.82 14.57 14.06 14.84 14.25C15.42 14.64 16.19 14.75 16.87 14.69C18.55 14.53 19.67 12.81 19.19 11.21C18.94 10.37 18.23 9.66 17.39 9.41C17 9.29 16.58 9.28 16.18 9.32C15.6 9.37 15.02 9.54 14.6 9.95C14.4 10.15 14.37 10.22 14.22 10.46C13.92 10.04 13.52 9.7 13.04 9.5C12.21 9.16 11.08 9.22 10.32 9.7C10.06 9.86 9.88 10.07 9.7 10.32C9.15 9.57 8.32 9.28 7.4 9.3C6.67 9.32 5.91 9.44 5.38 9.98C4.85 10.5 4.7 11.28 4.7 12C4.7 12.72 4.85 13.5 5.38 14.02C5.91 14.56 6.67 14.68 7.4 14.7C8.32 14.72 9.15 14.43 9.7 13.68z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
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
};
export const serverIcon: IconDrawing = {
  name: "server",
  paths: [
    {
      d: "M18.65 2.63L5.35 2.63C4.89 2.65 4.45 2.7 4.02 2.88C3.08 3.27 2.31 4.11 2.02 5.08C1.92 5.42 1.89 5.75 1.88 6.1L1.88 8.15C1.9 8.61 1.95 9.05 2.13 9.48C2.52 10.42 3.36 11.19 4.33 11.48C4.67 11.58 5 11.61 5.35 11.63L18.65 11.63C19.6 11.56 20.54 11.47 21.26 10.76C21.97 10.04 22.06 9.1 22.13 8.15L22.13 6.1C22.06 5.15 21.97 4.21 21.26 3.49C20.54 2.78 19.6 2.69 18.65 2.63zM7 4.65C6.34 4.67 5.65 4.77 5.16 5.26C4.68 5.74 4.55 6.45 4.55 7.1C4.55 7.75 4.68 8.46 5.16 8.94C5.5 9.28 5.96 9.45 6.43 9.51C7.28 9.63 8.11 9.46 8.73 8.83C9.43 8.14 9.65 7.07 9.27 6.16C8.9 5.27 7.97 4.62 7 4.65zM17.25 6.31L12.5 6.31C12.07 6.32 11.71 6.66 11.71 7.1C11.71 7.54 12.07 7.88 12.5 7.89L17.25 7.89C17.68 7.88 18.04 7.54 18.04 7.1C18.04 6.66 17.68 6.32 17.25 6.31z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M18.65 12.38L5.35 12.38C5 12.39 4.67 12.42 4.33 12.52C3.36 12.81 2.52 13.58 2.13 14.52C1.95 14.95 1.9 15.39 1.88 15.85L1.88 17.9C1.9 18.36 1.95 18.8 2.13 19.23C2.52 20.17 3.36 20.94 4.33 21.23C4.67 21.33 5 21.36 5.35 21.38L18.65 21.38C19.11 21.35 19.55 21.3 19.98 21.12C20.92 20.73 21.69 19.89 21.98 18.92C22.08 18.58 22.11 18.25 22.13 17.9L22.13 15.85C22.06 14.9 21.97 13.96 21.26 13.24C20.54 12.53 19.6 12.44 18.65 12.38zM5.27 15.17C4.53 15.9 4.38 17 4.7 17.97C5.04 18.98 6 19.35 7 19.35C7.65 19.35 8.36 19.22 8.84 18.74C9.32 18.26 9.45 17.55 9.45 16.9C9.45 15.9 9.08 14.94 8.07 14.6C7.1 14.28 6 14.43 5.27 15.17zM17.25 16.11L12.5 16.11C12.07 16.12 11.71 16.46 11.71 16.9C11.71 17.34 12.07 17.68 12.5 17.69L17.25 17.69C17.68 17.68 18.04 17.34 18.04 16.9C18.04 16.46 17.68 16.12 17.25 16.11z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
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
};
export const cloudIcon: IconDrawing = {
  name: "cloud",
  style:
    "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
  paths: [
    {
      d: "M6.9 19.25a4.3 4.3 0 0 1-0.6-8.55 5.9 5.9 0 0 1 11.4-0.4 4.5 4.5 0 0 1-0.6 8.95z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
  ],
};
export const cloudUploadIcon: IconDrawing = {
  name: "cloud-upload",
  paths: [
    {
      d: "M5.86 8.54C6 8.22 6.12 7.89 6.28 7.58C6.73 6.72 7.35 5.97 8.15 5.42C9.28 4.64 10.65 4.33 12.01 4.29C13.38 4.25 14.79 4.49 15.97 5.23C16.81 5.76 17.47 6.5 17.96 7.35C18.14 7.66 18.28 8 18.44 8.32C18.75 8.42 19.07 8.5 19.37 8.62C20.17 8.94 20.89 9.44 21.41 10.14C22.15 11.15 22.39 12.43 22.37 13.66C22.35 14.97 22.06 16.33 21.16 17.35C20.53 18.07 19.66 18.53 18.75 18.79C18.62 18.82 17.93 19.01 17.55 19.02C16.64 19.06 16.06 18.02 16.57 17.27C16.91 16.77 17.45 16.81 17.99 16.65C19.14 16.32 19.89 15.47 20.07 14.29C20.21 13.33 20.11 12.21 19.46 11.44C19.1 11.01 18.59 10.72 18.06 10.56C17.62 10.42 17.16 10.44 16.81 10.11C16.5 9.79 16.41 9.28 16.23 8.91C15.81 8.05 15.16 7.33 14.28 6.93C13.15 6.42 11.71 6.41 10.53 6.78C9.37 7.16 8.52 8.02 8.05 9.13C7.86 9.57 7.82 10.12 7.44 10.45C7.03 10.81 6.52 10.7 6.01 10.78C5.8 10.81 5.59 10.86 5.39 10.93C3.9 11.45 3.56 13.09 3.78 14.49C3.87 15.07 4.09 15.63 4.51 16.05C4.93 16.46 5.5 16.66 6.08 16.74C6.37 16.77 6.75 16.73 7.06 16.8C7.28 16.86 7.48 17.01 7.64 17.16C7.76 17.26 7.84 17.45 7.88 17.59C8.06 18.23 7.63 18.91 6.98 19.01C6.75 19.05 6.48 19.02 6.28 19.01C5.24 18.92 4.27 18.53 3.47 17.88C2.79 17.33 2.23 16.63 1.89 15.83C1.35 14.57 1.33 13.06 1.84 11.78C2.35 10.51 3.41 9.42 4.68 8.88C5.06 8.72 5.45 8.63 5.86 8.54z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M12 20.75V12.3M8.9 15.2l3.1-3.1 3.1 3.1",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
    },
  ],
};
export const codeIcon: IconDrawing = {
  name: "code",
  paths: [
    {
      d: "M8.69 16.88L8.58 16.74L4.27 12L8.58 7.26C8.99 6.8 8.96 6.08 8.51 5.67C8.05 5.25 7.34 5.29 6.92 5.74L1.92 11.24C1.53 11.68 1.53 12.32 1.92 12.76L6.92 18.26C7.31 18.67 7.92 18.74 8.39 18.42L8.69 16.88zM15.31 7.12L15.42 7.26L19.73 12L15.42 16.74C15.02 17.19 15.03 17.87 15.45 18.29C15.91 18.75 16.65 18.71 17.08 18.26L22.08 12.76C22.47 12.32 22.47 11.68 22.08 11.24L17.08 5.74C16.69 5.33 16.08 5.26 15.61 5.58L15.31 7.12z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M13.4 4.75l-2.8 14.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const terminalIcon: IconDrawing = {
  name: "terminal",
  paths: [
    {
      d: "M17.25 2.88L6.75 2.88C6.26 2.9 5.79 2.93 5.32 3.08C3.95 3.48 2.78 4.56 2.23 5.88C1.98 6.49 1.9 7.1 1.88 7.75L1.88 16.25C1.9 16.9 1.98 17.51 2.23 18.12C2.78 19.44 3.95 20.52 5.32 20.92C5.79 21.07 6.26 21.1 6.75 21.13L17.25 21.13C17.9 21.1 18.51 21.02 19.12 20.77C20.44 20.22 21.52 19.05 21.92 17.68C22.07 17.21 22.1 16.74 22.13 16.25L22.13 7.75C22.1 7.26 22.07 6.79 21.92 6.32C21.52 4.95 20.44 3.78 19.12 3.23C18.51 2.98 17.9 2.9 17.25 2.88zM11.64 10.36L8.64 7.36C7.74 6.47 6.26 6.45 5.36 7.36C4.45 8.26 4.47 9.74 5.36 10.64L6.71 12L5.36 13.36C4.5 14.22 4.45 15.63 5.26 16.54C6.14 17.54 7.7 17.57 8.64 16.64L10.46 14.82C10.22 16.24 11.31 17.57 12.75 17.58L16.75 17.58C18.02 17.57 19.08 16.52 19.08 15.25C19.08 13.98 18.02 12.93 16.75 12.93L12.75 12.93C12.52 12.93 12.31 12.96 12.09 13.02C12.5 12.11 12.34 11.07 11.64 10.36z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M7 9l3 3-3 3M12.75 15.25h4",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const bugIcon: IconDrawing = {
  name: "bug",
  paths: [
    {
      d: "M6.13 12L6.13 15.25C6.16 16.03 6.25 16.77 6.56 17.51C7.37 19.47 9.28 20.9 11.4 21.1C12.37 21.19 13.36 21.07 14.26 20.69C15.66 20.11 16.86 18.91 17.44 17.51C17.75 16.77 17.84 16.03 17.88 15.25L17.88 12C17.84 11.22 17.75 10.48 17.44 9.74C16.86 8.34 15.66 7.14 14.26 6.56C13.36 6.18 12.37 6.06 11.4 6.15C9.28 6.35 7.37 7.78 6.56 9.74C6.25 10.48 6.16 11.22 6.13 12zM14.33 16.2L14.33 12.2C14.32 10.93 13.27 9.88 12 9.88C10.73 9.88 9.68 10.93 9.68 12.2L9.68 16.2C9.68 17.47 10.73 18.52 12 18.52C13.27 18.52 14.32 17.47 14.33 16.2z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M8.75 7.6V6.25a3.25 3.25 0 0 1 6.5 0V7.6M3.25 13.25H7M17 13.25h3.75M4.25 6.75l3.3 2.9M19.75 6.75l-3.3 2.9M4.25 20l3.4-2.4M19.75 20l-3.4-2.4",
      "stroke-width": "2.25",
    },
    {
      d: "M12 12.2v4",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const gitBranchIcon: IconDrawing = {
  name: "git-branch",
  paths: [
    {
      d: "M3.85 5.25a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 1 0-4.8 0z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M3.85 19a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 1 0-4.8 0z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    { d: "M6.25 7.65v8.95M17.75 11.1a2.4 2.4 0 0 1-2.4 2.4H6.25", "stroke-width": "2.25" },
    {
      d: "M15.15 5.25a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:17.75px 5.25px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const gitCommitIcon: IconDrawing = {
  name: "git-commit",
  paths: [
    {
      d: "M7.01 13.13C6.87 12.38 6.87 11.62 7.01 10.88L2.75 10.88C2.14 10.88 1.63 11.38 1.63 12C1.63 12.62 2.14 13.12 2.75 13.13L7.01 13.13zM16.99 13.13L21.25 13.13C21.86 13.12 22.38 12.62 22.38 12C22.38 11.38 21.86 10.88 21.25 10.88L16.99 10.88C17.13 11.62 17.13 12.38 16.99 13.13z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M8.1 12a3.9 3.9 0 1 0 7.8 0 3.9 3.9 0 1 0-7.8 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const gitPullRequestIcon: IconDrawing = {
  name: "git-pull-request",
  paths: [
    {
      d: "M3.85 5.25a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 1 0-4.8 0z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M3.85 18.75a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 1 0-4.8 0z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M6.25 7.65v8.7M12.25 5.25h2.5a3 3 0 0 1 3 3v4.5M14.6 2.6L12 5.25l2.6 2.65",
      "stroke-width": "2.25",
    },
    {
      d: "M15.15 18.5a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:17.75px 18.5px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const packageIcon: IconDrawing = {
  name: "package",
  paths: [
    {
      d: "M10.49 1.85L8.46 2.98L8.63 3.07L17.23 7.87L17.6 8.12L19.91 6.81C20.29 6.61 20.77 6.73 20.99 7.11C21.2 7.49 21.06 7.96 20.69 8.19L18.39 9.49L18.43 9.9L18.43 13.1C18.42 14.37 17.37 15.43 16.1 15.43C14.83 15.43 13.78 14.37 13.78 13.1L13.78 12.1L12.79 12.66L12.79 21.2C12.78 21.63 12.44 21.99 12 21.99C11.56 21.99 11.22 21.63 11.21 21.2L11.21 12.66L3.31 8.19C2.94 7.96 2.8 7.49 3.01 7.11C3.23 6.73 3.71 6.61 4.09 6.81L12 11.3L12.91 10.78L6.37 7.13C5.55 6.66 5.09 5.76 5.19 4.82L3.79 5.61C3.32 5.91 2.9 6.23 2.62 6.72C2.33 7.21 2.26 7.73 2.23 8.29L2.23 15.71C2.26 16.27 2.33 16.79 2.62 17.28C2.9 17.77 3.32 18.09 3.79 18.39L10.49 22.15C10.98 22.39 11.45 22.58 12 22.58C12.55 22.58 13.02 22.39 13.51 22.15L20.21 18.39C20.68 18.09 21.1 17.77 21.38 17.28C21.67 16.79 21.74 16.27 21.78 15.71L21.78 8.29C21.74 7.73 21.67 7.21 21.38 6.72C21.1 6.23 20.68 5.91 20.21 5.61L13.51 1.85C13.02 1.61 12.55 1.42 12 1.42C11.45 1.42 10.98 1.61 10.49 1.85z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M7.5 5.1l8.6 4.8v3.2",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const apiIcon: IconDrawing = {
  name: "api",
  paths: [
    {
      d: "M17.25 4.63L6.75 4.63C6.1 4.65 5.49 4.73 4.88 4.98C3.56 5.53 2.48 6.7 2.08 8.07C1.93 8.54 1.9 9.01 1.88 9.5L1.88 14.5C1.9 15.15 1.98 15.76 2.23 16.37C2.78 17.69 3.95 18.77 5.32 19.17C5.79 19.32 6.26 19.35 6.75 19.38L17.25 19.38C17.9 19.35 18.51 19.27 19.12 19.02C20.44 18.47 21.52 17.3 21.92 15.93C22.07 15.46 22.1 14.99 22.13 14.5L22.13 9.5C22.1 9.01 22.07 8.54 21.92 8.07C21.52 6.7 20.44 5.53 19.12 4.98C18.51 4.73 17.9 4.65 17.25 4.63zM5.78 8.55L4.03 14.05C3.71 15.09 4.16 16.25 5.13 16.79C6.09 17.32 7.27 17.08 8 16.28C8.84 17.2 10.18 17.33 11.18 16.59C12.68 17.71 14.84 16.71 14.92 14.84L15.28 14.73C15.28 15.99 16.3 17.06 17.57 17.07C18.85 17.09 19.92 16.03 19.93 14.75L19.93 9.25C19.92 8.33 19.37 7.48 18.52 7.11C17.67 6.75 16.69 6.93 16.02 7.55C15.33 7.14 14.64 6.95 13.85 6.93L12.6 6.93C11.48 6.93 10.51 7.74 10.31 8.84C10.11 8.23 9.85 7.69 9.3 7.32C8.02 6.46 6.26 7.1 5.78 8.55z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M6.25 14.75L8 9.25l1.75 5.5M12.6 14.75v-5.5h1.25a1.7 1.7 0 0 1 0 3.4H12.6M17.6 9.25v5.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const processorIcon: IconDrawing = {
  name: "processor",
  paths: [
    {
      d: "M15.25 4.38L8.75 4.38C8.17 4.4 7.61 4.47 7.07 4.7C5.89 5.18 4.92 6.24 4.56 7.47C4.43 7.89 4.39 8.31 4.38 8.75L4.38 15.25C4.4 15.83 4.47 16.39 4.7 16.93C5.18 18.11 6.24 19.08 7.47 19.44C7.89 19.57 8.31 19.61 8.75 19.63L15.25 19.63C15.69 19.61 16.11 19.57 16.53 19.44C17.76 19.08 18.82 18.11 19.3 16.93C19.53 16.39 19.6 15.83 19.63 15.25L19.63 8.75C19.61 8.31 19.57 7.89 19.44 7.47C19.08 6.24 18.11 5.18 16.93 4.7C16.39 4.47 15.83 4.4 15.25 4.38zM12.9 8.4L11.1 8.4C10.36 8.45 9.63 8.52 9.07 9.07C8.52 9.63 8.45 10.36 8.4 11.1L8.4 12.9C8.42 13.26 8.46 13.6 8.6 13.94C9.03 14.97 10.01 15.55 11.1 15.6L12.9 15.6C13.26 15.58 13.6 15.54 13.94 15.4C14.97 14.97 15.55 13.99 15.6 12.9L15.6 11.1C15.55 10.36 15.48 9.63 14.93 9.07C14.37 8.52 13.64 8.45 12.9 8.4z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M9 2.4v0.9M15 2.4v0.9M9 20.7v0.9M15 20.7v0.9M2.4 9h0.9M2.4 15h0.9M20.7 9h0.9M20.7 15h0.9",
      "stroke-width": "2.25",
    },
    {
      d: "M11.1 9.6h1.8a1.5 1.5 0 0 1 1.5 1.5v1.8a1.5 1.5 0 0 1-1.5 1.5h-1.8a1.5 1.5 0 0 1-1.5-1.5v-1.8a1.5 1.5 0 0 1 1.5-1.5z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const integrationIcon: IconDrawing = {
  name: "integration",
  paths: [
    {
      d: "M17 8.38L7 8.38C6.52 8.38 6.13 8.77 6.13 9.25L6.13 11.75C6.16 12.53 6.25 13.27 6.56 14.01C7.32 15.85 9.08 17.26 11.05 17.56C11.23 17.58 11.41 17.6 11.59 17.61C11.72 17.62 11.87 17.58 12 17.58C12.13 17.58 12.28 17.62 12.41 17.61C12.59 17.6 12.77 17.58 12.95 17.56C14.74 17.29 16.34 16.11 17.2 14.51C17.67 13.64 17.83 12.73 17.88 11.75L17.88 9.25C17.87 8.77 17.48 8.38 17 8.38z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    { d: "M9.25 3.5v5.75M14.75 3.5v5.75", "stroke-width": "2.25" },
    {
      d: "M12 19.9v1.4",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const qrCodeIcon: IconDrawing = {
  name: "qr-code",
  paths: [
    {
      d: "M5.25 3.25h2.75a2 2 0 0 1 2 2v2.75a2 2 0 0 1-2 2h-2.75a2 2 0 0 1-2-2v-2.75a2 2 0 0 1 2-2z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M16 3.25h2.75a2 2 0 0 1 2 2v2.75a2 2 0 0 1-2 2h-2.75a2 2 0 0 1-2-2v-2.75a2 2 0 0 1 2-2z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M5.25 14h2.75a2 2 0 0 1 2 2v2.75a2 2 0 0 1-2 2h-2.75a2 2 0 0 1-2-2v-2.75a2 2 0 0 1 2-2z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M14 14.25v2.5M17.4 20.75h3.35v-2.5M20.75 14.25v0.01M14 20.75v0.01",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const webhookIcon: IconDrawing = {
  name: "webhook",
  paths: [
    { d: "M3.25 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0z", fill: "currentColor", "stroke-width": "1.75" },
    { d: "M14.75 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0z", fill: "currentColor", "stroke-width": "1.75" },
    { d: "M9.25 17h5.5M7.8 14.4l2.6-4.5M16.2 14.4l-3-5.2", "stroke-width": "2.25" },
    {
      d: "M9 6.25a3 3 0 1 0 6 0 3 3 0 1 0-6 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 6.25px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const deployIcon: IconDrawing = {
  name: "deploy",
  paths: [
    {
      d: "M9.68 9.98L4.25 12.67C3.87 12.89 3.54 13.12 3.31 13.49C2.88 14.19 2.88 15.21 3.31 15.91C3.54 16.29 3.88 16.52 4.25 16.73L10.99 20.07C11.69 20.38 12.31 20.38 13.01 20.07L19.75 16.73C20.13 16.51 20.46 16.28 20.69 15.91C21.12 15.21 21.12 14.19 20.69 13.49C20.46 13.11 20.12 12.88 19.75 12.67L14.33 9.98L14.33 13.4C14.32 14.67 13.27 15.73 12 15.73C10.73 15.73 9.68 14.67 9.68 13.4L9.68 9.98z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M12 13.4V3.2M8.4 6.7L12 3.1l3.6 3.6",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
    },
  ],
};
export const logIcon: IconDrawing = {
  name: "log",
  paths: [
    { d: "M8.5 5h12M8.5 12h12M8.5 19h7", "stroke-width": "2.25" },
    {
      d: "M3.75 3.75v2.5M3.75 10.75v2.5M3.75 17.75v2.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const auditIcon: IconDrawing = {
  name: "audit",
  paths: [
    {
      d: "M3.63 6.25L3.63 17.75C3.64 18.17 3.68 18.56 3.79 18.96C4.14 20.12 5.05 21.11 6.17 21.57C6.68 21.79 7.2 21.85 7.75 21.88L16.25 21.88C16.8 21.85 17.32 21.79 17.83 21.57C18.95 21.11 19.86 20.12 20.21 18.96C20.32 18.56 20.36 18.17 20.38 17.75L20.38 9.65C20.35 9.13 20.29 8.64 20.09 8.16C19.89 7.68 19.59 7.29 19.24 6.91L15.59 3.26C15.21 2.91 14.82 2.61 14.34 2.41C13.86 2.21 13.37 2.15 12.85 2.13L7.75 2.13C7.2 2.15 6.68 2.21 6.17 2.43C5.05 2.89 4.14 3.88 3.79 5.04C3.68 5.44 3.64 5.83 3.63 6.25zM16.25 13.26L16.29 13.3L17.7 14.81C18.56 15.74 18.52 17.23 17.59 18.1C16.66 18.97 15.17 18.91 14.3 17.99L12.9 16.49L12.89 16.47C11.57 16.55 10.11 16.46 9.13 15.47C8.32 14.67 8.1 13.49 8.1 12.4C8.1 11.31 8.32 10.13 9.13 9.33C9.69 8.76 10.46 8.48 11.24 8.36C11.95 8.26 12.71 8.26 13.4 8.47C14.55 8.81 15.54 9.72 16 10.83C16.32 11.6 16.34 12.44 16.25 13.26z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M9.3 12.4a2.9 2.9 0 1 0 5.8 0 2.9 2.9 0 1 0-5.8 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12.2px 12.4px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
    {
      d: "M14.6 14.9l1.4 1.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12.2px 12.4px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const testIcon: IconDrawing = {
  name: "test",
  style: "transform-origin:12px 3.25px;transform:rotate(calc(var(--culmen-icon-swing,0)*14deg))",
  paths: [
    {
      d: "M14.25 2.38L9.75 2.38C9.27 2.38 8.88 2.77 8.88 3.25L8.88 8.51L4.09 16.66C3.88 17.07 3.7 17.46 3.64 17.92C3.45 19.21 4.18 20.64 5.3 21.3C5.83 21.61 6.4 21.69 7 21.73L17.01 21.73C17.46 21.7 17.89 21.66 18.32 21.48C19.53 20.99 20.4 19.64 20.39 18.34C20.39 17.73 20.18 17.2 19.9 16.66L15.13 8.51L15.13 3.25C15.12 2.77 14.73 2.38 14.25 2.38zM14 13.88L10 13.88C8.73 13.88 7.68 14.93 7.68 16.2C7.68 17.47 8.73 18.52 10 18.52L14 18.52C15.27 18.52 16.33 17.47 16.33 16.2C16.33 14.93 15.27 13.88 14 13.88z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    { d: "M8.25 3.25h7.5", "stroke-width": "2.25" },
    { d: "M10 16.2h4", stroke: "var(--culmen-icon-peak,currentColor)", "stroke-width": "2.25" },
  ],
};
export const layersIcon: IconDrawing = {
  name: "layers",
  paths: [
    {
      d: "M4 13l7 3.45a2.3 2.3 0 0 0 2 0L20 13M4 17.25l7 3.45a2.3 2.3 0 0 0 2 0l7-3.45",
      "stroke-width": "2.25",
    },
    {
      d: "M11 3.5a2.3 2.3 0 0 1 2 0l6.6 3.2a1.2 1.2 0 0 1 0 2.2L13 12.1a2.3 2.3 0 0 1-2 0L4.4 8.9a1.2 1.2 0 0 1 0-2.2z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
    },
  ],
};
export const calendarIcon: IconDrawing = {
  name: "calendar",
  paths: [
    {
      d: "M17 3.88L7 3.88C6.53 3.9 6.09 3.93 5.64 4.07C4.35 4.45 3.23 5.48 2.71 6.72C2.48 7.3 2.4 7.88 2.38 8.5L2.38 17C2.4 17.47 2.43 17.91 2.57 18.36C2.95 19.65 3.98 20.77 5.22 21.29C5.8 21.52 6.38 21.6 7 21.63L17 21.63C17.62 21.6 18.2 21.52 18.78 21.29C20.02 20.77 21.05 19.65 21.43 18.36C21.57 17.91 21.6 17.47 21.63 17L21.63 8.5C21.6 7.88 21.52 7.3 21.29 6.72C20.77 5.48 19.65 4.45 18.36 4.07C17.91 3.93 17.47 3.9 17 3.88zM7 9.46L17 9.46C17.43 9.47 17.79 9.81 17.79 10.25C17.79 10.69 17.43 11.03 17 11.04L7 11.04C6.57 11.03 6.21 10.69 6.21 10.25C6.21 9.81 6.57 9.47 7 9.46zM13.8 12.05L15.8 12.05C16.51 12.1 17.22 12.17 17.75 12.7C18.28 13.23 18.35 13.94 18.4 14.65L18.4 15.95C18.35 17 17.8 17.95 16.8 18.36C16.47 18.49 16.15 18.53 15.8 18.55L13.8 18.55C13.09 18.5 12.38 18.43 11.85 17.9C11.32 17.37 11.25 16.66 11.2 15.95L11.2 14.65C11.25 13.94 11.32 13.23 11.85 12.7C12.38 12.17 13.09 12.1 13.8 12.05z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    { d: "M8 2.75v3.5M16 2.75v3.5", "stroke-width": "2.25" },
    {
      d: "M13.8 13.25h2a1.4 1.4 0 0 1 1.4 1.4v1.3a1.4 1.4 0 0 1-1.4 1.4h-2a1.4 1.4 0 0 1-1.4-1.4v-1.3a1.4 1.4 0 0 1 1.4-1.4z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:14.8px 15.25px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const calendarAddIcon: IconDrawing = {
  name: "calendar-add",
  paths: [
    {
      d: "M17 3.88L7 3.88C6.53 3.9 6.09 3.93 5.64 4.07C4.35 4.45 3.23 5.48 2.71 6.72C2.48 7.3 2.4 7.88 2.38 8.5L2.38 17C2.4 17.47 2.43 17.91 2.57 18.36C2.95 19.65 3.98 20.77 5.22 21.29C5.8 21.52 6.38 21.6 7 21.63L17 21.63C17.62 21.6 18.2 21.52 18.78 21.29C20.02 20.77 21.05 19.65 21.43 18.36C21.57 17.91 21.6 17.47 21.63 17L21.63 8.5C21.6 7.88 21.52 7.3 21.29 6.72C20.77 5.48 19.65 4.45 18.36 4.07C17.91 3.93 17.47 3.9 17 3.88zM7 9.36L17 9.36C17.43 9.37 17.79 9.71 17.79 10.15C17.79 10.59 17.43 10.93 17 10.94L12.71 10.94C13.66 11.25 14.3 12.13 14.32 13.13C15.58 13.15 16.63 14.19 16.63 15.45C16.63 16.71 15.58 17.75 14.32 17.77C14.3 19.03 13.26 20.08 12 20.08C10.74 20.08 9.7 19.03 9.68 17.77C8.42 17.75 7.38 16.71 7.38 15.45C7.38 14.19 8.42 13.15 9.68 13.13C9.7 12.13 10.34 11.25 11.29 10.94L7 10.94C6.57 10.93 6.21 10.59 6.21 10.15C6.21 9.71 6.57 9.37 7 9.36z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    { d: "M8 2.75v3.5M16 2.75v3.5", "stroke-width": "2.25" },
    {
      d: "M12 13.15v4.6M9.7 15.45h4.6",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 15.6px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const clockIcon: IconDrawing = {
  name: "clock",
  paths: [
    {
      d: "M4.84 4.84C3.67 6.01 2.77 7.43 2.29 9.03C1.63 11.24 1.73 13.75 2.62 15.89C3.13 17.12 3.9 18.22 4.84 19.16C6.01 20.33 7.43 21.23 9.03 21.71C11.24 22.37 13.75 22.27 15.89 21.38C17.12 20.87 18.22 20.1 19.16 19.16C20.1 18.22 20.87 17.12 21.38 15.89C22.27 13.75 22.37 11.24 21.71 9.03C21.23 7.43 20.33 6.01 19.16 4.84C18.22 3.9 17.12 3.13 15.89 2.62C13.75 1.73 11.24 1.63 9.03 2.29C7.43 2.77 6.01 3.67 4.84 4.84zM14.33 10.72L14.33 6.75C14.32 5.48 13.27 4.43 12 4.43C10.73 4.43 9.68 5.48 9.68 6.75L9.68 12C9.68 12.8 10.09 13.54 10.76 13.97L14.26 16.17C15.39 16.86 16.9 16.48 17.54 15.31C18.12 14.25 17.76 12.88 16.74 12.23L14.33 10.72z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M12 6.75V12l3.5 2.2",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const historyIcon: IconDrawing = {
  name: "history",
  paths: [
    { d: "M4.4 7.6A8.9 8.9 0 1 1 3.1 12M3.75 3.25V7.9h4.65", "stroke-width": "2.25" },
    {
      d: "M12.2 7.5v4.75l3.1 2",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const alarmIcon: IconDrawing = {
  name: "alarm",
  style: "transform-origin:12px 13px;transform:rotate(calc(var(--culmen-icon-swing,0)*14deg))",
  paths: [
    {
      d: "M5.9 6.9C5.1 7.7 4.44 8.64 4.01 9.69C3.25 11.51 3.17 13.65 3.73 15.53C4.13 16.89 4.9 18.1 5.9 19.1C6.9 20.1 8.11 20.87 9.47 21.27C11.35 21.83 13.49 21.75 15.31 20.99C16.36 20.56 17.3 19.9 18.1 19.1C19.1 18.1 19.87 16.89 20.27 15.53C20.83 13.65 20.75 11.51 19.99 9.69C19.56 8.64 18.9 7.7 18.1 6.9C17.1 5.9 15.89 5.13 14.53 4.73C12.65 4.17 10.51 4.25 8.69 5.01C7.64 5.44 6.7 6.1 5.9 6.9zM14.33 11.74L14.33 9.1C14.32 7.83 13.27 6.78 12 6.78C10.73 6.78 9.68 7.83 9.68 9.1L9.68 13C9.68 13.78 10.07 14.51 10.73 14.95L13.33 16.65C14.44 17.35 15.96 17.01 16.62 15.85C17.22 14.79 16.88 13.42 15.87 12.75L14.33 11.74z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    { d: "M3 6.75L6.25 4M21 6.75L17.75 4", "stroke-width": "2.25" },
    {
      d: "M12 9.1V13l2.6 1.7",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
    },
  ],
};
export const waitIcon: IconDrawing = {
  name: "wait",
  paths: [
    {
      d: "M17.5 2.38L6.5 2.38C6.02 2.38 5.63 2.77 5.63 3.25L5.63 6.35C5.66 7.15 5.76 7.9 6.1 8.63C6.44 9.36 6.95 9.92 7.53 10.47L9.35 12L7.54 13.53C6.95 14.08 6.44 14.63 6.1 15.37C5.76 16.1 5.66 16.85 5.63 17.65L5.63 20.75C5.63 21.23 6.02 21.62 6.5 21.63L17.5 21.63C17.98 21.62 18.37 21.23 18.38 20.75L18.38 17.65C18.34 16.85 18.24 16.1 17.9 15.37C17.56 14.64 17.05 14.08 16.47 13.53L14.65 12L16.46 10.47C17.05 9.92 17.56 9.37 17.9 8.63C18.24 7.9 18.34 7.15 18.38 6.35L18.38 3.25C18.37 2.77 17.98 2.38 17.5 2.38zM13.4 15.08L10.6 15.08C9.33 15.08 8.28 16.13 8.28 17.4C8.28 18.67 9.33 19.72 10.6 19.73L13.4 19.73C14.67 19.72 15.73 18.67 15.73 17.4C15.73 16.13 14.67 15.08 13.4 15.08z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M10.6 17.4h2.8",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const timelineIcon: IconDrawing = {
  name: "timeline",
  paths: [
    {
      d: "M4.75 3h6a2 2 0 0 1 2 2v0a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2v0a2 2 0 0 1 2-2z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M13.25 17h6a2 2 0 0 1 2 2v0a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2v0a2 2 0 0 1 2-2z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M8.5 10h7a2 2 0 0 1 2 2v0a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v0a2 2 0 0 1 2-2z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    },
  ],
};
export const milestoneIcon: IconDrawing = {
  name: "milestone",
  paths: [
    {
      d: "M6.28 10.88L2.5 10.88C1.89 10.88 1.38 11.38 1.38 12C1.38 12.62 1.89 13.12 2.5 13.13L6.28 13.13C6.12 12.76 5.99 12.41 5.99 12C5.99 11.59 6.11 11.24 6.28 10.88zM17.72 13.13L21.5 13.13C22.11 13.12 22.63 12.62 22.63 12C22.63 11.38 22.11 10.88 21.5 10.88L17.72 10.88C17.88 11.24 18.01 11.59 18.01 12C18.01 12.41 17.88 12.76 17.72 13.13z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M10.7 7.9a1.85 1.85 0 0 1 2.6 0l2.8 2.8a1.85 1.85 0 0 1 0 2.6l-2.8 2.8a1.85 1.85 0 0 1-2.6 0l-2.8-2.8a1.85 1.85 0 0 1 0-2.6z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const dependencyIcon: IconDrawing = {
  name: "dependency",
  paths: [
    {
      d: "M12.62 4.96C12.3 5.62 12.3 6.38 12.62 7.04C12.53 7.83 12.41 8.6 11.79 9.17C11.17 9.75 10.36 9.82 9.55 9.88L4.95 9.88C4.11 9.82 3.27 9.74 2.64 9.11C2.01 8.48 1.93 7.64 1.88 6.8L1.88 5.2C1.89 4.89 1.91 4.6 2 4.3C2.26 3.44 2.94 2.69 3.77 2.35C4.15 2.19 4.54 2.14 4.95 2.13L9.55 2.13C10.36 2.18 11.17 2.25 11.79 2.83C12.41 3.4 12.53 4.17 12.62 4.96z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M4.95 15h4.6a2.2 2.2 0 0 1 2.2 2.2v1.6a2.2 2.2 0 0 1 -2.2 2.2h-4.6a2.2 2.2 0 0 1 -2.2 -2.2v-1.6a2.2 2.2 0 0 1 2.2 -2.2z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M15.2 18h2.05a3.75 3.75 0 0 0 3.75-3.75v-4.5a3.75 3.75 0 0 0-3.75-3.75h-2.3M17.1 3.6l-2.4 2.4 2.4 2.4",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const taskIcon: IconDrawing = {
  name: "task",
  paths: [
    {
      d: "M18.43 10.75C18.71 12.04 18.7 13.39 18.32 14.67C17.77 16.51 16.41 18.12 14.72 19.03C12.82 20.06 10.41 20.16 8.42 19.33C7.07 18.78 5.91 17.78 5.09 16.58C3.74 14.59 3.5 11.89 4.42 9.67C5.06 8.11 6.3 6.77 7.78 5.97C9.56 5 11.81 4.86 13.72 5.53C14.51 5.8 15.18 6.23 15.85 6.73L17.42 5.1C16.53 4.41 15.63 3.82 14.56 3.43C12.05 2.52 9.08 2.7 6.72 3.98C4.79 5.02 3.17 6.77 2.33 8.81C1.13 11.7 1.45 15.23 3.21 17.82C4.28 19.39 5.8 20.69 7.56 21.42C10.15 22.49 13.3 22.36 15.78 21.02C17.98 19.83 19.76 17.74 20.48 15.33C21.11 13.21 20.97 10.96 20.21 8.91L18.43 10.75z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M8 11.9l3.1 3.1L20.75 5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const subtaskIcon: IconDrawing = {
  name: "subtask",
  paths: [
    {
      d: "M4.65 3h1.95a1.9 1.9 0 0 1 1.9 1.9v1.95a1.9 1.9 0 0 1 -1.9 1.9h-1.95a1.9 1.9 0 0 1 -1.9 -1.9v-1.95a1.9 1.9 0 0 1 1.9 -1.9z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    { d: "M12 5.85h8.75M5.6 8.75v5.95a3 3 0 0 0 2.35 2.95", "stroke-width": "2.25" },
    {
      d: "M13.5 14.65h2a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2v-2a2 2 0 0 1 2 -2z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:14.5px 17.65px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const kanbanIcon: IconDrawing = {
  name: "kanban",
  paths: [
    {
      d: "M5.1 3.5h0.6a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-0.6a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M18.3 3.5h0.6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-0.6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M11.8 3.5h0.4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-0.4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
    },
  ],
};
export const deadlineIcon: IconDrawing = {
  name: "deadline",
  paths: [
    {
      d: "M19.76 11.02C19.55 10.87 19.33 10.76 19.09 10.68C18.8 10.36 18.76 9.96 18.62 9.55C18.55 9.35 18.47 9.15 18.38 8.95C18.03 8.19 17.53 7.49 16.93 6.9C15.85 5.86 14.45 5.13 12.97 4.91C10.35 4.54 7.75 5.65 6.17 7.76C4.76 9.65 4.4 12.24 5.22 14.45C5.67 15.66 6.47 16.74 7.47 17.56C7.96 17.95 8.5 18.28 9.08 18.53C9.48 18.7 9.88 18.83 10.3 18.92C10.63 18.99 11.03 18.99 11.34 19.16C11.98 19.52 12.12 20.41 11.61 20.94C11.11 21.45 10.41 21.25 9.79 21.11C9.52 21.05 9.24 20.98 8.97 20.89C5.76 19.86 3.24 16.96 2.68 13.63C2.39 11.97 2.53 10.2 3.14 8.61C3.85 6.78 5.18 5.15 6.83 4.08C9.67 2.23 13.49 2.1 16.44 3.76C17.43 4.32 18.34 5.04 19.08 5.91C19.44 6.33 19.76 6.78 20.04 7.26C20.32 7.74 20.55 8.25 20.73 8.79C20.81 9 20.99 9.47 21.02 9.81C21.08 10.52 20.46 11.09 19.76 11.02zM12.88 7.5L12.88 11.39L14.27 12.31C14.78 12.65 14.93 13.35 14.59 13.87C14.25 14.39 13.55 14.52 13.03 14.19L11.13 12.94C10.82 12.73 10.63 12.38 10.63 12L10.63 7.5C10.63 6.89 11.13 6.38 11.75 6.38C12.37 6.38 12.87 6.89 12.88 7.5z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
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
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
    },
  ],
};
export const priorityIcon: IconDrawing = {
  name: "priority",
  paths: [
    { d: "M4 20v-4M9.35 20v-7.5", "stroke-width": "2.25" },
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
};
export const goalIcon: IconDrawing = {
  name: "goal",
  paths: [
    {
      d: "M9.97 8.79C9.41 8.99 9.01 9.33 8.67 9.82L2.02 19.76C1.66 20.34 2.04 21.1 2.73 21.12L19.34 21.58C19.79 21.55 20.2 21.5 20.6 21.27C21.43 20.8 21.98 19.75 21.85 18.8C21.8 18.46 21.67 18.18 21.51 17.87L17.66 10.97C17.05 9.91 15.61 9.55 14.54 10.11C14.13 10.32 13.87 10.66 13.59 11.01L12.84 9.83C12.5 9.33 12.1 8.99 11.53 8.79C11.01 8.96 10.49 8.96 9.97 8.79z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M10.75 6.6V2.4l5.25 2.1-5.25 2.1",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
    },
  ],
};
export const launchIcon: IconDrawing = {
  name: "launch",
  style:
    "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*1.5px),calc(var(--culmen-icon-play,0)*-1.5px))",
  paths: [
    {
      d: "M7.6 9L6.9 10.2C6.66 10.66 6.47 11.11 6.53 11.65C6.59 12.18 6.89 12.57 7.23 12.97L11.04 16.78C11.43 17.11 11.82 17.41 12.35 17.47C12.88 17.54 13.33 17.34 13.79 17.11L14.99 16.41C17.11 15.13 18.99 13.35 20.17 11.16C21.02 9.58 21.49 7.82 21.61 6.04C21.65 5.39 21.63 4.75 21.62 4.1C21.62 3.67 21.47 3.2 21.16 2.89C20.85 2.58 20.38 2.43 19.94 2.43C19.3 2.42 18.66 2.4 18.02 2.44C16.23 2.56 14.48 3.02 12.9 3.86C10.7 5.03 8.89 6.89 7.6 9zM12.1 9C12.13 9.78 12.24 10.59 12.83 11.18C13.39 11.74 14.23 11.9 15 11.9C15.77 11.9 16.61 11.74 17.17 11.18C17.58 10.77 17.78 10.23 17.85 9.68C18 8.66 17.79 7.69 17.05 6.95C16.23 6.13 14.96 5.86 13.89 6.31C12.83 6.75 12.06 7.85 12.1 9z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M8.2 9.6H5.3a1 1 0 0 0-0.85 0.5l-1.6 2.75M14.4 15.8v2.9a1 1 0 0 1-0.5 0.85l-2.75 1.6",
      "stroke-width": "2.25",
    },
    {
      d: "M13.3 9a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
    },
    {
      d: "M6.4 16.1c-1.6 0.6-2.6 2.2-2.9 4.4 2.2-0.3 3.8-1.3 4.4-2.9",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
    },
  ],
};
export const streakIcon: IconDrawing = {
  name: "streak",
  paths: [
    {
      d: "M13.46 2.73C13.37 2.41 13.27 2.1 12.98 1.9C12.49 1.54 11.69 1.62 11.2 1.94C10.8 2.21 10.58 2.65 10.39 3.08C9.71 4.64 9.62 6.37 9.59 8.05C9.35 7.78 9.06 7.57 8.72 7.48C8.31 7.37 7.91 7.35 7.53 7.54C7.03 7.8 6.65 8.36 6.34 8.78C5.67 9.71 5.11 10.73 4.78 11.83C4.47 12.85 4.36 13.91 4.46 14.97C4.76 17.9 6.92 20.51 9.76 21.33C11.4 21.81 13.25 21.72 14.82 21.06C15.96 20.57 16.95 19.78 17.73 18.83C19.24 17 19.7 14.55 19.15 12.26C18.81 10.86 18.13 9.57 17.32 8.4C16.74 7.54 16.41 7.18 15.73 6.38C14.97 5.48 14.14 4.57 13.67 3.48C13.56 3.21 13.53 3 13.46 2.73zM12.13 15.48C12 15.47 11.87 15.44 11.79 15.33C11.69 15.2 11.69 14.99 11.65 14.82C11.59 14.57 11.48 14.32 11.33 14.1C10.95 13.54 10.34 13.17 9.67 13.09C8.54 12.96 7.45 13.69 7.16 14.79C6.98 15.43 7.13 16.11 7.3 16.74C7.61 17.9 8.27 18.93 9.34 19.52C9.89 19.82 10.49 19.98 11.1 20.06C11.56 20.12 12.14 20.18 12.62 20.08C13.82 19.83 14.64 18.65 14.45 17.44C14.26 16.27 13.27 15.52 12.13 15.48z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M9.4 15.4a2.75 2.75 0 0 0 2.75 2.4",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const achievementIcon: IconDrawing = {
  name: "achievement",
  style: "transform-origin:12px 2.75px;transform:rotate(calc(var(--culmen-icon-swing,0)*14deg))",
  paths: [
    {
      d: "M6.79 4.04C4.86 5.96 4.15 8.8 4.93 11.42C5.27 12.58 5.93 13.61 6.79 14.46C8.71 16.39 11.55 17.1 14.17 16.32C15.33 15.98 16.36 15.32 17.21 14.46C18.07 13.61 18.73 12.58 19.07 11.42C19.85 8.8 19.14 5.96 17.21 4.04C16.36 3.18 15.33 2.52 14.17 2.18C11.55 1.4 8.71 2.11 6.79 4.04zM10.19 6.86C10.37 6.44 10.53 5.98 10.87 5.67C11.4 5.17 12.35 5.13 12.95 5.52C13.42 5.83 13.6 6.37 13.81 6.86C14.34 6.92 14.92 6.92 15.36 7.28C15.98 7.79 16.19 8.81 15.74 9.5C15.53 9.81 15.21 10.05 14.93 10.3C15.01 10.67 15.13 11.06 15.11 11.43C15.07 12.25 14.3 12.96 13.49 13C12.93 13.03 12.46 12.7 12 12.44C11.54 12.7 11.07 13.03 10.51 13C9.79 12.96 9.06 12.37 8.92 11.66C8.83 11.21 8.97 10.75 9.07 10.3C8.79 10.05 8.47 9.81 8.26 9.5C7.81 8.81 8.02 7.79 8.64 7.28C9.08 6.92 9.66 6.92 10.19 6.86z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M8.3 14.6L6.9 20.4a0.7 0.7 0 0 0 1 0.8L12 19l4.1 2.2a0.7 0.7 0 0 0 1-0.8l-1.4-5.8",
      "stroke-width": "2.25",
    },
    {
      d: "M11.54 6.77A0.5 0.5 0 0 1 12.46 6.77L12.93 7.82A0.3 0.3 0 0 0 13.17 7.99L14.32 8.12A0.5 0.5 0 0 1 14.6 8.99L13.74 9.76A0.3 0.3 0 0 0 13.65 10.04L13.89 11.17A0.5 0.5 0 0 1 13.15 11.71L12.15 11.14A0.3 0.3 0 0 0 11.85 11.14L10.85 11.71A0.5 0.5 0 0 1 10.11 11.17L10.35 10.04A0.3 0.3 0 0 0 10.26 9.76L9.4 8.99A0.5 0.5 0 0 1 9.68 8.12L10.83 7.99A0.3 0.3 0 0 0 11.07 7.82z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
    },
  ],
};
export const recurringIcon: IconDrawing = {
  name: "recurring",
  paths: [
    {
      d: "M3.6 9.5a8.75 8.75 0 0 1 15.6-2.4M19.75 3.25v4.1h-4.1M20.4 14.5a8.75 8.75 0 0 1-15.6 2.4M4.25 20.75v-4.1h4.1",
      "stroke-width": "2.25",
    },
    {
      d: "M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const bagIcon: IconDrawing = {
  name: "bag",
  paths: [
    {
      d: "M16.6 2.88L7.4 2.88C6.51 2.93 5.64 3.03 4.95 3.66C4.25 4.29 4.07 5.14 3.93 6.02L2.93 17.52C2.91 18.06 2.93 18.56 3.1 19.07C3.48 20.17 4.42 21.11 5.53 21.46C5.92 21.58 6.3 21.61 6.7 21.63L17.3 21.63C17.7 21.61 18.08 21.58 18.47 21.46C19.58 21.11 20.52 20.17 20.9 19.07C21.07 18.56 21.09 18.06 21.07 17.52L20.07 6.02C19.93 5.13 19.75 4.28 19.05 3.65C18.36 3.02 17.49 2.93 16.6 2.88zM12 9.93C11.61 9.91 11.21 9.83 10.99 9.47C10.77 9.11 10.86 8.67 10.77 8.27C10.6 7.47 10.01 6.8 9.23 6.54C7.95 6.12 6.53 6.92 6.23 8.24C6.15 8.6 6.17 8.98 6.2 9.34C6.25 9.91 6.38 10.46 6.6 10.99C7.18 12.38 8.37 13.57 9.76 14.15C11.16 14.73 12.84 14.73 14.24 14.15C15.3 13.71 16.22 12.92 16.87 11.97C17.89 10.46 18.56 7.44 16.34 6.58C15.22 6.15 13.91 6.67 13.4 7.76C13.28 8 13.21 8.26 13.19 8.52C13.17 8.71 13.18 8.91 13.13 9.09C12.98 9.57 12.5 9.94 12 9.93z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M8.5 8.75a3.5 3.5 0 0 0 7 0",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*1.5px))",
    },
  ],
};
export const paymentIcon: IconDrawing = {
  name: "payment",
  paths: [
    {
      d: "M17.75 3.88L6.25 3.88C5.63 3.9 5.05 3.98 4.47 4.21C3.23 4.73 2.2 5.85 1.82 7.14C1.68 7.59 1.65 8.03 1.63 8.5L1.63 15.5C1.65 15.97 1.68 16.41 1.82 16.86C2.2 18.15 3.23 19.27 4.47 19.79C5.05 20.02 5.63 20.1 6.25 20.13L17.75 20.13C18.22 20.1 18.66 20.07 19.11 19.93C20.4 19.55 21.52 18.52 22.04 17.28C22.27 16.7 22.35 16.12 22.38 15.5L22.38 8.5C22.35 7.88 22.27 7.3 22.04 6.72C21.52 5.48 20.4 4.45 19.11 4.07C18.66 3.93 18.22 3.9 17.75 3.88zM2.5 8.71L21.5 8.71C21.93 8.72 22.29 9.06 22.29 9.5C22.29 9.94 21.93 10.28 21.5 10.29L2.5 10.29C2.07 10.28 1.71 9.94 1.71 9.5C1.71 9.06 2.07 8.72 2.5 8.71zM10 11.4L7.2 11.4C6.54 11.44 5.89 11.51 5.4 12C4.91 12.49 4.84 13.14 4.8 13.8L4.8 14.8C4.84 15.46 4.91 16.11 5.4 16.6C5.89 17.09 6.54 17.16 7.2 17.2L10 17.2C10.97 17.16 11.84 16.64 12.22 15.72C12.35 15.42 12.39 15.12 12.4 14.8L12.4 13.8C12.36 13.14 12.29 12.49 11.8 12C11.31 11.51 10.66 11.44 10 11.4z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M7.2 12.6h2.8a1.2 1.2 0 0 1 1.2 1.2v1a1.2 1.2 0 0 1-1.2 1.2h-2.8a1.2 1.2 0 0 1-1.2-1.2v-1a1.2 1.2 0 0 1 1.2-1.2z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*2px),calc(var(--culmen-icon-play,0)*0px))",
    },
  ],
};
export const receiptIcon: IconDrawing = {
  name: "receipt",
  paths: [
    {
      d: "M6.85 2.13C6.17 2.17 5.5 2.24 4.99 2.74C4.49 3.25 4.42 3.92 4.38 4.6L4.38 19.81C4.4 20.12 4.44 20.41 4.61 20.68C4.92 21.18 5.56 21.51 6.15 21.48C6.46 21.46 6.72 21.33 6.99 21.17L8.2 20.36L9.61 21.32C9.91 21.52 10.29 21.52 10.59 21.32L12 20.36L13.41 21.32C13.71 21.52 14.09 21.52 14.39 21.32L15.8 20.36L17.01 21.17C17.27 21.33 17.53 21.46 17.85 21.48C18.44 21.52 19.08 21.18 19.39 20.68C19.56 20.4 19.6 20.11 19.63 19.8L19.63 4.6C19.58 3.92 19.51 3.25 19.01 2.74C18.5 2.24 17.83 2.17 17.15 2.13L6.85 2.13zM15 5.43L9 5.43C7.93 5.43 6.98 6.17 6.74 7.21C6.48 8.29 7.05 9.42 8.06 9.88C7.05 10.33 6.48 11.46 6.74 12.54C6.99 13.58 7.93 14.32 9 14.33L15 14.33C16.07 14.32 17.02 13.58 17.26 12.54C17.52 11.46 16.95 10.33 15.94 9.88C16.95 9.42 17.52 8.29 17.26 7.21C17.02 6.17 16.07 5.43 15 5.43z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M9 7.75h6M9 12h6",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const walletIcon: IconDrawing = {
  name: "wallet",
  paths: [
    {
      d: "M16.75 4.13L5.75 4.13C5.36 4.14 4.99 4.17 4.61 4.28C3.53 4.61 2.59 5.47 2.16 6.51C1.96 6.99 1.9 7.48 1.88 8L1.88 17C1.95 18.06 2.05 19.11 2.84 19.91C3.64 20.7 4.69 20.8 5.75 20.88L18.5 20.88C18.98 20.85 19.44 20.8 19.89 20.61C20.87 20.2 21.67 19.33 21.98 18.31C22.08 17.96 22.11 17.61 22.13 17.25L22.13 10.7C22.09 10.08 22.03 9.48 21.69 8.93C21.37 8.41 20.91 8.12 20.38 7.86C20.38 6.63 20.09 5.32 18.96 4.63C18.27 4.22 17.53 4.18 16.75 4.13zM6.5 7.96L14.5 7.96C14.93 7.97 15.29 8.31 15.29 8.75C15.29 9.19 14.93 9.53 14.5 9.54L6.5 9.54C6.07 9.53 5.71 9.19 5.71 8.75C5.71 8.31 6.07 7.97 6.5 7.96zM14.2 14.2C14.2 13.48 14.35 12.7 14.88 12.18C15.51 11.54 16.58 11.39 17.44 11.55C18.3 11.71 19.07 12.35 19.4 13.16C19.94 14.45 19.5 16.26 18.08 16.73C17.09 17.06 15.66 17.01 14.88 16.22C14.35 15.7 14.2 14.92 14.2 14.2z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M15.4 14.2a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:16.9px 14.2px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const giftIcon: IconDrawing = {
  name: "gift",
  paths: [
    {
      d: "M14.15 10.13C14.26 10.41 14.32 10.69 14.33 11L14.33 20.75C14.32 21.06 14.26 21.34 14.15 21.63L16.75 21.63C17.3 21.6 17.82 21.54 18.33 21.32C19.45 20.86 20.36 19.87 20.71 18.71C20.82 18.31 20.86 17.92 20.88 17.5L20.88 11C20.87 10.52 20.48 10.13 20 10.13L14.15 10.13zM9.85 10.13C9.74 10.41 9.68 10.69 9.68 11L9.68 20.75C9.68 21.06 9.74 21.34 9.85 21.63L7.25 21.63C6.7 21.6 6.18 21.54 5.67 21.32C4.55 20.86 3.64 19.87 3.29 18.71C3.18 18.31 3.14 17.92 3.13 17.5L3.13 11C3.13 10.52 3.52 10.13 4 10.13L9.85 10.13z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M13.25 9.04C13.92 9.47 14.32 10.21 14.33 11L14.33 11.88L19.65 11.88C20.65 11.83 21.55 11.3 21.94 10.35C22.07 10.04 22.11 9.73 22.13 9.4L22.13 8.35C22.08 7.67 22.01 7 21.51 6.49C20.87 5.86 19.96 5.88 19.13 5.88C18.88 6.47 18.85 6.65 18.43 7.14C17.15 8.62 15.06 8.86 13.25 9.04zM4.87 5.88C5.12 6.47 5.15 6.65 5.57 7.14C6.85 8.62 8.94 8.86 10.75 9.04C10.08 9.47 9.68 10.21 9.68 11L9.68 11.88L4.35 11.88C3.35 11.83 2.45 11.3 2.06 10.35C1.93 10.04 1.89 9.73 1.88 9.4L1.88 8.35C1.92 7.27 2.55 6.3 3.62 5.98C4.03 5.86 4.45 5.88 4.87 5.88z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M12 11v9.75M12 6.75C9.6 6.75 7 6.2 7 4.5c0-1 0.8-1.75 1.85-1.75C10.8 2.75 12 5 12 6.75zM12 6.75c2.4 0 5-0.55 5-2.25 0-1-0.8-1.75-1.85-1.75C13.2 2.75 12 5 12 6.75z",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
    },
  ],
};
export const deliveryIcon: IconDrawing = {
  name: "delivery",
  style:
    "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*1.5px),calc(var(--culmen-icon-play,0)*0px))",
  paths: [
    {
      d: "M5.25 3.88C4.33 3.94 3.41 4.03 2.72 4.72C2.03 5.41 1.94 6.33 1.88 7.25L1.88 14.25C1.92 15.14 2.03 16.05 2.67 16.73C3.02 17.11 3.44 17.28 3.91 17.46C4 16.67 4.13 15.91 4.75 15.35C5.36 14.8 6.21 14.65 7 14.65C7.81 14.65 8.69 14.81 9.29 15.39C9.92 16 10.03 16.8 10.1 17.63L14 17.63C14.05 16.88 14.15 16.14 14.66 15.55C14.93 15.23 15.25 15.06 15.63 14.89L15.63 7.25C15.56 6.33 15.47 5.41 14.78 4.72C14.09 4.03 13.17 3.94 12.25 3.88L5.25 3.88z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M17.15 8.13L14.75 8.13C14.27 8.13 13.88 8.52 13.88 9L13.88 16.75C13.88 16.93 13.93 17.08 14.02 17.24C14.15 16.5 14.31 15.8 14.91 15.3C15.52 14.79 16.34 14.65 17.1 14.65C17.9 14.65 18.77 14.81 19.37 15.38C20 15.96 20.11 16.75 20.2 17.55C20.61 17.44 20.98 17.32 21.31 17.02C21.89 16.49 21.98 15.74 22.03 15L22.03 13.8C22 13.13 21.83 12.55 21.48 11.97L19.99 9.68C19.65 9.21 19.3 8.8 18.78 8.51C18.26 8.23 17.73 8.16 17.15 8.13z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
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
};
export const dollarIcon: IconDrawing = {
  name: "dollar",
  paths: [
    {
      d: "M4.84 4.84C3.67 6.01 2.77 7.43 2.29 9.03C1.63 11.24 1.73 13.75 2.62 15.89C3.13 17.12 3.9 18.22 4.84 19.16C6.01 20.33 7.43 21.23 9.03 21.71C11.24 22.37 13.75 22.27 15.89 21.38C17.12 20.87 18.22 20.1 19.16 19.16C20.1 18.22 20.87 17.12 21.38 15.89C22.27 13.75 22.37 11.24 21.71 9.03C21.23 7.43 20.33 6.01 19.16 4.84C18.22 3.9 17.12 3.13 15.89 2.62C13.75 1.73 11.24 1.63 9.03 2.29C7.43 2.77 6.01 3.67 4.84 4.84zM14.31 6.05C14.95 6.33 15.51 6.65 15.97 7.18C17.06 8.44 17.57 10.48 16.06 11.59C16.38 11.95 16.65 12.31 16.82 12.77C17.09 13.46 17.12 14.23 17.03 14.96C16.93 15.82 16.61 16.66 15.99 17.27C15.5 17.76 14.93 17.99 14.3 18.23C14.13 19.37 13.13 20.24 11.97 20.22C10.81 20.21 9.82 19.31 9.69 18.15C9.05 17.87 8.49 17.55 8.03 17.02C6.93 15.74 6.44 13.78 7.92 12.63C7.69 12.36 7.47 12.09 7.31 11.76C6.76 10.65 6.79 9.22 7.36 8.12C7.85 7.18 8.72 6.51 9.68 6.1C9.79 4.92 10.79 3.99 11.97 3.98C13.16 3.96 14.18 4.87 14.31 6.05z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M14.7 9.7c-0.3-1.1-1.35-1.7-2.7-1.7-1.6 0-2.75 0.8-2.75 2 0 3 5.5 1.3 5.5 4.2 0 1.2-1.15 2-2.75 2-1.35 0-2.4-0.6-2.7-1.7M12 6.3V8M12 16.2v1.7",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const invoiceIcon: IconDrawing = {
  name: "invoice",
  paths: [
    {
      d: "M3.63 6.25L3.63 17.75C3.64 18.17 3.68 18.56 3.79 18.96C4.14 20.12 5.05 21.11 6.17 21.57C6.68 21.79 7.2 21.85 7.75 21.88L16.25 21.88C16.8 21.85 17.32 21.79 17.83 21.57C18.95 21.11 19.86 20.12 20.21 18.96C20.32 18.56 20.36 18.17 20.38 17.75L20.38 9.65C20.35 9.13 20.29 8.64 20.09 8.16C19.89 7.68 19.59 7.29 19.24 6.91L15.59 3.26C15.21 2.91 14.82 2.61 14.34 2.41C13.86 2.21 13.37 2.15 12.85 2.13L7.75 2.13C7.2 2.15 6.68 2.21 6.17 2.43C5.05 2.89 4.14 3.88 3.79 5.04C3.68 5.44 3.64 5.83 3.63 6.25zM8.25 6.46L11.25 6.46C11.68 6.47 12.04 6.81 12.04 7.25C12.04 7.69 11.68 8.03 11.25 8.04L8.25 8.04C7.82 8.03 7.46 7.69 7.46 7.25C7.46 6.81 7.82 6.47 8.25 6.46zM15.97 13.41C16.64 14.46 16.7 15.81 16.24 16.97C15.72 18.31 14.41 18.9 13.06 19.07C11.99 19.19 10.82 19.16 9.81 18.74C8.07 18.03 6.69 15.75 8.02 14.1C7.37 13.04 7.3 11.69 7.76 10.53C8.28 9.19 9.59 8.6 10.94 8.43C12.22 8.28 13.65 8.36 14.77 9.05C16.21 9.94 17.17 11.98 15.97 13.41z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M14.2 11.9c-0.3-0.8-1.1-1.2-2.2-1.2-1.3 0-2.2 0.6-2.2 1.5 0 2.2 4.4 1 4.4 3.1 0 0.9-0.9 1.5-2.2 1.5-1.1 0-1.9-0.4-2.2-1.2",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const refundIcon: IconDrawing = {
  name: "refund",
  paths: [
    { d: "M4.4 7.6A8.9 8.9 0 1 1 3.1 12M3.9 3.6v3.9h3", "stroke-width": "2.25" },
    {
      d: "M14.6 10c-0.3-0.95-1.2-1.5-2.4-1.5-1.4 0-2.4 0.7-2.4 1.75 0 2.55 4.8 1.15 4.8 3.6 0 1.05-1 1.75-2.4 1.75-1.2 0-2.1-0.55-2.4-1.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const subscriptionIcon: IconDrawing = {
  name: "subscription",
  paths: [
    {
      d: "M18.63 4.66L18.63 3.9C18.63 3.29 19.13 2.78 19.75 2.78C20.37 2.78 20.87 3.29 20.88 3.9L20.88 7.1C20.87 7.72 20.37 8.22 19.75 8.23L16.65 8.23C16.47 8.22 16.16 8.18 16.03 8.04C15.95 7.95 15.9 7.84 15.82 7.75C15.75 7.66 15.66 7.58 15.59 7.49C15.51 7.37 15.52 7.15 15.53 7.02C15.57 6.39 16.1 5.98 16.71 5.98C16.09 5.51 15.49 5.1 14.76 4.82C13.51 4.35 12.12 4.28 10.82 4.5C9.72 4.68 8.67 5 7.73 5.59C6.53 6.34 5.64 7.45 5.08 8.74C4.89 9.16 4.77 9.95 4.36 10.33C3.73 10.9 2.71 10.58 2.51 9.77C2.35 9.13 2.85 8.19 3.04 7.76C3.23 7.33 3.45 6.91 3.7 6.51C4.4 5.37 5.34 4.4 6.47 3.69C7.69 2.93 9.06 2.51 10.47 2.28C11.96 2.03 13.52 2.07 14.97 2.49C15.99 2.79 16.95 3.29 17.79 3.93C18.08 4.16 18.35 4.42 18.63 4.66zM7.87 15.9C7.7 15.82 7.54 15.78 7.35 15.78L4.25 15.78C3.63 15.78 3.13 16.28 3.13 16.9L3.13 20.1C3.13 20.71 3.63 21.23 4.25 21.23C4.87 21.23 5.37 20.71 5.38 20.1L5.38 19.34C5.65 19.58 5.92 19.84 6.21 20.07C7.05 20.71 8.01 21.21 9.03 21.51C10.48 21.93 12.04 21.97 13.53 21.72C14.94 21.49 16.31 21.07 17.53 20.31C18.66 19.6 19.6 18.63 20.3 17.49C20.55 17.09 20.77 16.67 20.96 16.24C21.15 15.81 21.65 14.87 21.49 14.23C21.29 13.42 20.26 13.11 19.64 13.67C19.23 14.05 19.11 14.84 18.92 15.26C18.36 16.55 17.47 17.66 16.27 18.41C15.33 19 14.28 19.32 13.18 19.5C11.88 19.72 10.49 19.65 9.24 19.18C8.51 18.9 7.91 18.49 7.29 18.02C8.03 18.02 8.6 17.4 8.45 16.66C8.23 16.43 8.04 16.18 7.87 15.9z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M14.4 10c-0.3-0.95-1.2-1.5-2.4-1.5-1.4 0-2.4 0.7-2.4 1.75 0 2.55 4.8 1.15 4.8 3.6 0 1.05-1 1.75-2.4 1.75-1.2 0-2.1-0.55-2.4-1.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const locationIcon: IconDrawing = {
  name: "location",
  paths: [
    {
      d: "M18.1 4.55C17.3 3.75 16.36 3.09 15.31 2.66C12.72 1.58 9.56 1.86 7.23 3.45C4.88 5.05 3.29 7.77 3.38 10.65C3.43 12.59 4 14.37 5.01 16.03C5.92 17.52 7.1 18.83 8.38 20.02C9.48 21.04 10.84 22.44 12.53 22.11C13.74 21.87 14.79 20.79 15.63 20.01C16.09 19.59 16.53 19.15 16.95 18.69C18.37 17.15 19.6 15.37 20.22 13.35C20.81 11.4 20.78 9.23 19.99 7.34C19.56 6.29 18.9 5.35 18.1 4.55zM7.9 10.5C7.9 8.86 8.9 7.33 10.43 6.7C11.23 6.37 12.11 6.34 12.96 6.46C13.74 6.58 14.51 6.86 15.08 7.43C15.88 8.23 16.1 9.41 16.1 10.5C16.1 11.59 15.88 12.77 15.08 13.58C14.51 14.14 13.74 14.42 12.96 14.54C12.11 14.66 11.23 14.63 10.43 14.3C8.9 13.67 7.9 12.14 7.9 10.5z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M9.1 10.5a2.9 2.9 0 1 0 5.8 0 2.9 2.9 0 1 0-5.8 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 10.5px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const mapIcon: IconDrawing = {
  name: "map",
  paths: [
    {
      d: "M3.92 4.74C3.39 4.99 2.91 5.27 2.58 5.77C2.24 6.27 2.16 6.81 2.13 7.4L2.13 17.61C2.15 17.99 2.2 18.34 2.38 18.68C2.93 19.72 4.19 20.17 5.27 19.76L8.17 18.62C8.45 18.52 8.7 18.52 8.98 18.62L14.38 20.72C15.11 20.96 15.75 20.96 16.48 20.71L20.08 19.26C20.61 19.01 21.09 18.73 21.42 18.23C21.76 17.73 21.84 17.19 21.88 16.6L21.88 6.39C21.85 6.01 21.8 5.66 21.62 5.32C21.07 4.28 19.81 3.82 18.73 4.24L15.83 5.38C15.55 5.48 15.3 5.48 15.02 5.38L9.62 3.28C8.89 3.04 8.25 3.04 7.52 3.29L3.92 4.74zM9.39 4L9.39 17.7C9.38 18.13 9.04 18.49 8.6 18.49C8.16 18.49 7.82 18.13 7.81 17.7L7.81 4C7.82 3.57 8.16 3.21 8.6 3.21C9.04 3.21 9.38 3.57 9.39 4zM17.58 10.2L17.58 15.2C17.57 16.47 16.52 17.52 15.25 17.52C13.98 17.52 12.93 16.47 12.93 15.2L12.93 10.2C12.93 8.93 13.98 7.88 15.25 7.88C16.52 7.88 17.57 8.93 17.58 10.2z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M15.25 10.2v5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const compassIcon: IconDrawing = {
  name: "compass",
  paths: [
    {
      d: "M4.84 4.84C3.67 6.01 2.77 7.43 2.29 9.03C1.63 11.24 1.73 13.75 2.62 15.89C3.13 17.12 3.9 18.22 4.84 19.16C6.01 20.33 7.43 21.23 9.03 21.71C11.24 22.37 13.75 22.27 15.89 21.38C17.12 20.87 18.22 20.1 19.16 19.16C20.1 18.22 20.87 17.12 21.38 15.89C22.27 13.75 22.37 11.24 21.71 9.03C21.23 7.43 20.33 6.01 19.16 4.84C18.22 3.9 17.12 3.13 15.89 2.62C13.75 1.73 11.24 1.63 9.03 2.29C7.43 2.77 6.01 3.67 4.84 4.84zM17.27 9.23L15.11 14.13C14.89 14.59 14.58 14.89 14.13 15.11L9.23 17.27C8.86 17.4 8.51 17.5 8.11 17.43C7.39 17.29 6.71 16.62 6.57 15.89C6.5 15.5 6.6 15.14 6.73 14.77L8.89 9.87C9.11 9.41 9.42 9.11 9.87 8.89L14.77 6.73C15.12 6.58 15.51 6.5 15.89 6.57C16.61 6.71 17.29 7.39 17.43 8.11C17.5 8.5 17.4 8.86 17.27 9.23z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M15.25 7.83A0.7 0.7 0 0 1 16.17 8.75L14.01 13.65A0.7 0.7 0 0 1 13.65 14.01L8.75 16.17A0.7 0.7 0 0 1 7.83 15.25L9.99 10.35A0.7 0.7 0 0 1 10.35 9.99z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style: "transform-origin:12px 12px;transform:rotate(calc(var(--culmen-icon-swing,0)*14deg))",
    },
  ],
};
export const navigationIcon: IconDrawing = {
  name: "navigation",
  paths: [
    {
      d: "M10.63 4.68A1.5 1.5 0 0 1 13.37 4.68L19.2 17.79A1.5 1.5 0 0 1 17.2 19.77L12.62 17.68A1.5 1.5 0 0 0 11.38 17.68L6.8 19.77A1.5 1.5 0 0 1 4.8 17.79z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
    },
  ],
};
export const globeIcon: IconDrawing = {
  name: "globe",
  paths: [
    {
      d: "M9.35 2.2C8.73 2.39 8.12 2.59 7.53 2.88C5.68 3.8 4.09 5.34 3.09 7.14C2.62 7.98 2.34 8.85 2.1 9.77C2.32 9.71 2.53 9.68 2.75 9.68L6.08 9.68C6.31 8.3 6.62 6.98 7.18 5.69C7.74 4.41 8.5 3.3 9.35 2.2zM2.1 14.23C2.34 15.15 2.62 16.02 3.09 16.86C4.09 18.66 5.68 20.2 7.53 21.12C8.12 21.41 8.73 21.61 9.35 21.8C8.5 20.7 7.74 19.59 7.18 18.31C6.62 17.02 6.31 15.7 6.08 14.33L2.75 14.33C2.53 14.32 2.32 14.29 2.1 14.23zM14.65 21.8C15.27 21.61 15.88 21.41 16.47 21.12C18.32 20.2 19.91 18.66 20.92 16.86C21.38 16.02 21.66 15.15 21.9 14.23C21.68 14.29 21.47 14.32 21.25 14.33L17.92 14.33C17.69 15.7 17.38 17.02 16.82 18.31C16.26 19.59 15.5 20.7 14.65 21.8zM21.9 9.77C21.66 8.85 21.38 7.98 20.92 7.14C19.91 5.34 18.32 3.8 16.47 2.88C15.88 2.59 15.27 2.39 14.65 2.2C15.5 3.3 16.26 4.41 16.82 5.69C17.38 6.98 17.69 8.3 17.92 9.68L21.25 9.68C21.47 9.68 21.68 9.71 21.9 9.77zM13.2 9.68C12.96 8.54 12.57 7.51 12 6.5C11.43 7.51 11.04 8.54 10.8 9.68L13.2 9.68zM10.8 14.33C11.04 15.46 11.43 16.49 12 17.5C12.57 16.49 12.96 15.46 13.2 14.33L10.8 14.33z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M12 2.75c2.4 2.4 3.75 5.6 3.75 9.25S14.4 18.85 12 21.25C9.6 18.85 8.25 15.65 8.25 12S9.6 5.15 12 2.75zM2.75 12h18.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*-0.22),calc(1 + var(--culmen-icon-play,0)*0))",
    },
  ],
};
export const buildingIcon: IconDrawing = {
  name: "building",
  paths: [
    {
      d: "M11.95 1.88L6.55 1.88C6.18 1.89 5.83 1.92 5.47 2.03C4.44 2.33 3.55 3.15 3.14 4.14C2.95 4.6 2.9 5.06 2.88 5.55L2.88 18.45C2.89 18.82 2.92 19.17 3.03 19.53C3.33 20.56 4.15 21.45 5.14 21.86C5.77 22.12 6.43 22.13 7.1 22.13C6.99 21.84 6.93 21.56 6.93 21.25L6.93 16.75C6.93 15.48 7.98 14.43 9.25 14.43C10.52 14.43 11.57 15.48 11.58 16.75L11.58 21.25C11.57 21.56 11.51 21.84 11.4 22.13C12.07 22.13 12.73 22.12 13.36 21.86C14.35 21.45 15.17 20.56 15.47 19.53C15.58 19.17 15.61 18.82 15.63 18.45L15.63 5.55C15.56 4.55 15.46 3.55 14.71 2.79C13.95 2.04 12.95 1.94 11.95 1.88zM11 6.21L7.5 6.21C7.07 6.22 6.71 6.56 6.71 7C6.71 7.44 7.07 7.78 7.5 7.79L11 7.79C11.43 7.78 11.79 7.44 11.79 7C11.79 6.56 11.43 6.22 11 6.21zM11 10.21L7.5 10.21C7.07 10.22 6.71 10.56 6.71 11C6.71 11.44 7.07 11.78 7.5 11.79L11 11.79C11.43 11.78 11.79 11.44 11.79 11C11.79 10.56 11.43 10.22 11 10.21z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M14.75 9.25h2.75a2.75 2.75 0 0 1 2.75 2.75v6.5a2.75 2.75 0 0 1-2.75 2.75h-2.75z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M9.25 16.75v4.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const businessIcon: IconDrawing = {
  name: "business",
  paths: [
    {
      d: "M17.5 6.13L6.5 6.13C5.88 6.15 5.3 6.23 4.72 6.46C3.48 6.98 2.45 8.1 2.07 9.39C1.93 9.84 1.9 10.28 1.88 10.75L1.88 16.5C1.9 16.97 1.93 17.41 2.07 17.86C2.45 19.15 3.48 20.27 4.72 20.79C5.3 21.02 5.88 21.1 6.5 21.13L17.5 21.13C18.12 21.1 18.7 21.02 19.28 20.79C20.52 20.27 21.55 19.15 21.93 17.86C22.07 17.41 22.1 16.97 22.13 16.5L22.13 10.75C22.1 10.13 22.02 9.55 21.79 8.97C21.27 7.73 20.15 6.7 18.86 6.32C18.41 6.18 17.97 6.15 17.5 6.13zM17.25 10.68L6.75 10.68C5.48 10.68 4.43 11.73 4.43 13C4.43 14.27 5.48 15.32 6.75 15.33L17.25 15.33C18.52 15.32 19.58 14.27 19.58 13C19.58 11.73 18.52 10.68 17.25 10.68z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M8.25 7V6a2.25 2.25 0 0 1 2.25-2.25h3A2.25 2.25 0 0 1 15.75 6v1",
      "stroke-width": "2.25",
    },
    {
      d: "M6.75 13h10.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
export const educationIcon: IconDrawing = {
  name: "education",
  paths: [
    {
      d: "M10.65 3.47L2.67 7.51C2.35 7.69 2.07 7.88 1.88 8.19C1.51 8.77 1.51 9.63 1.87 10.21C2.06 10.52 2.34 10.71 2.65 10.88L10.65 14.93C11.09 15.12 11.52 15.27 12 15.27C12.48 15.27 12.91 15.12 13.35 14.93L19.53 11.8C19.8 11.59 20.09 11.44 20.42 11.35L21.33 10.89C21.65 10.71 21.93 10.52 22.12 10.21C22.49 9.63 22.49 8.77 22.13 8.19C21.94 7.88 21.66 7.69 21.35 7.52L13.35 3.47C12.91 3.28 12.48 3.13 12 3.13C11.52 3.13 11.09 3.28 10.65 3.47z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    { d: "M6.5 12.1v4.3c0 1.7 2.5 3.1 5.5 3.1s5.5-1.4 5.5-3.1v-4.3", "stroke-width": "2.25" },
    {
      d: "M21 13.6v4",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:21px 13.6px;transform:rotate(calc(var(--culmen-icon-swing,0)*14deg))",
    },
  ],
};
export const sunIcon: IconDrawing = {
  name: "sun",
  paths: [
    {
      d: "M12 2.5v1.25M12 20.25v1.25M2.5 12h1.25M20.25 12h1.25M5.3 5.3l0.85 0.85M17.85 17.85l0.85 0.85M5.3 18.7l0.85-0.85M17.85 6.15l0.85-0.85",
      "stroke-width": "2.25",
    },
    {
      d: "M7.8 12a4.2 4.2 0 1 0 8.4 0 4.2 4.2 0 1 0-8.4 0z",
      fill: "var(--culmen-icon-peak,currentColor)",
      stroke: "none",
      style:
        "transform-origin:12px 12px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const moonIcon: IconDrawing = {
  name: "moon",
  paths: [
    {
      d: "M10.4 3.6a0.9 0.9 0 0 1 1 1.3 6.9 6.9 0 0 0 8.7 9.7 0.9 0.9 0 0 1 1.1 1.15A8.9 8.9 0 1 1 10.4 3.6z",
      fill: "currentColor",
      "stroke-width": "1.75",
    },
    {
      d: "M17.5 3.5v4.5M15.25 5.75h4.5",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:17.5px 5.75px;transform:scale(calc(1 + var(--culmen-icon-play,0)*0.2),calc(1 + var(--culmen-icon-play,0)*0.2))",
    },
  ],
};
export const weatherIcon: IconDrawing = {
  name: "weather",
  paths: [
    {
      d: "M15.94 13.59C16.82 13.79 17.62 14.05 18.22 14.76C18.83 15.47 19.07 16.43 19.12 17.34C19.17 18.12 19.1 18.93 18.76 19.65C18.33 20.54 17.51 21.11 16.59 21.41C16.36 21.48 15.93 21.62 15.6 21.63L6.72 21.63C6.13 21.63 5.57 21.59 5 21.39C3.63 20.9 2.51 19.7 2.16 18.29C1.67 16.32 2.54 14.23 4.31 13.23C4.74 12.98 5.19 12.85 5.67 12.74C5.81 12.47 5.93 12.19 6.09 11.92C6.51 11.22 7.08 10.61 7.79 10.2C8.53 9.78 9.37 9.59 10.21 9.57C10.53 9.56 10.85 9.59 11.17 9.6C11.24 9.61 11.35 9.61 11.42 9.63C11.64 9.72 11.83 9.82 12.06 9.87C12.21 9.91 12.37 9.92 12.53 9.93C12.6 9.93 12.66 9.9 12.72 9.92C13.32 10.12 13.89 10.41 14.37 10.83C15.23 11.57 15.63 12.54 15.94 13.59z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M12.55 7.6a3.1 3.1 0 1 1 5.85 2M15.5 2.7v0.2M21.2 8.1h0.2M19.45 4.25l0.15-0.15M11.55 4.25l-0.15-0.15",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      style:
        "transform-origin:12px 12px;transform:translate(calc(var(--culmen-icon-play,0)*0px),calc(var(--culmen-icon-play,0)*-1.2px))",
    },
  ],
};
export const healthIcon: IconDrawing = {
  name: "health",
  paths: [
    {
      d: "M12 21.58C13.38 21.58 14.58 20.45 15.58 19.7C18.11 17.78 20.53 15.37 21.59 12.31C21.97 11.23 22.1 10.33 22.12 9.19C22.15 7.95 21.8 6.63 21.06 5.63C20.3 4.59 19.18 3.95 17.99 3.54C16.94 3.19 15.8 3.04 14.71 3.28C13.95 3.44 13.24 3.78 12.63 4.26C12.41 4.43 12.21 4.63 12 4.82C11.79 4.63 11.59 4.43 11.37 4.26C10.76 3.78 10.05 3.44 9.29 3.28C8.2 3.04 7.06 3.19 6.01 3.54C4.82 3.95 3.7 4.59 2.94 5.63C2.2 6.64 1.85 7.96 1.88 9.2C1.9 10.34 2.03 11.23 2.41 12.31C3.47 15.37 5.89 17.78 8.42 19.69C9.41 20.45 10.62 21.57 12 21.58zM7.55 9.78C7.2 9.78 6.85 9.75 6.5 9.81C5.91 9.91 5.37 10.25 5.02 10.74C4.49 11.47 4.43 12.46 4.88 13.25C5.29 13.97 6.07 14.42 6.9 14.43L8.9 14.43C9.42 14.41 9.9 14.25 10.31 13.95L11 15.39C11.76 16.99 13.97 17.16 15.01 15.73L15.91 14.43L17.1 14.43C18.37 14.42 19.43 13.37 19.43 12.1C19.43 10.83 18.37 9.78 17.1 9.78L14.7 9.78C14.32 9.78 13.96 9.87 13.62 10.04L12.7 8.11C11.87 6.44 9.52 6.34 8.58 7.95L7.55 9.78z",
      fill: "currentColor",
      stroke: "none",
      "fill-rule": "evenodd",
    },
    {
      d: "M6.9 12.1h2l1.7-3 2.5 5.3 1.6-2.3h2.4",
      stroke: "var(--culmen-icon-peak,currentColor)",
      "stroke-width": "2.25",
      pathLength: "1",
      style:
        "stroke-dasharray:var(--culmen-icon-dash,none);stroke-dashoffset:max(0px,calc(var(--culmen-icon-play,0)*1.1px))",
    },
  ],
};
