import type { IconModel } from "./model.ts";

export const addIcon: IconModel = {
  name: "add",
  line: "M12 4v16M4 12h16",
  motion: "turn",
  origin: [12, 12],
  moves: "all",
};
export const addCircleIcon: IconModel = {
  name: "add-circle",
  body: ["M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z"],
  peak: "M12 7.9v8.2M7.9 12h8.2",
  motion: "pop",
  origin: [12, 12],
};
export const removeIcon: IconModel = {
  name: "remove",
  line: "M4 12h16",
  motion: "slide",
  moves: "all",
};
export const closeIcon: IconModel = {
  name: "close",
  line: "M5.5 5.5l13 13M18.5 5.5l-13 13",
  motion: "turn",
  origin: [12, 12],
  moves: "all",
};
export const closeCircleIcon: IconModel = {
  name: "close-circle",
  body: ["M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z"],
  peak: "M9.1 9.1l5.8 5.8M14.9 9.1l-5.8 5.8",
  motion: "pop",
  origin: [12, 12],
};
export const checkIcon: IconModel = {
  name: "check",
  peak: "M4.25 12.9l5.1 5.1L19.75 6.5",
  motion: "draw",
};
export const checkAllIcon: IconModel = {
  name: "check-all",
  line: "M2.75 12.75l4.4 4.4 8.6-9.6",
  peak: "M8.6 12.75l4.4 4.4 8.6-9.6",
  motion: "draw",
};
export const searchIcon: IconModel = {
  name: "search",
  ring: ["M3.25 10.25a7 7 0 1 0 14 0 7 7 0 1 0-14 0z"],
  peak: "M17.75 17.75L20.9 20.9",
  motion: "sweep",
  origin: [10.25, 10.25],
  moves: "all",
};
export const filterIcon: IconModel = {
  name: "filter",
  line: "M2.75 6h18.5",
  peak: "M6.25 12.25h11.5M10 18.5h4",
  motion: "dip",
};
export const filterOffIcon: IconModel = {
  name: "filter-off",
  body: [],
  line: "M2.75 6h18.5M6.25 12.25h11.5M10 18.5h4",
  peak: "M3.5 3.5l17 17",
  motion: "draw",
};
export const sortIcon: IconModel = {
  name: "sort",
  line: "M7 19.5v-15M3.75 7.75L7 4.5l3.25 3.25",
  peak: "M17 4.5v15M13.75 16.25L17 19.5l3.25-3.25",
  motion: "dip",
};
export const sortAscendingIcon: IconModel = {
  name: "sort-ascending",
  line: "M3.25 6h5M3.25 12h7M3.25 18h9",
  peak: "M17.5 19V5M14.25 8.25L17.5 5l3.25 3.25",
  motion: "rise",
};
export const sortDescendingIcon: IconModel = {
  name: "sort-descending",
  line: "M3.25 6h9M3.25 12h7M3.25 18h5",
  peak: "M17.5 5v14M14.25 15.75L17.5 19l3.25-3.25",
  motion: "dip",
};
export const refreshIcon: IconModel = {
  name: "refresh",
  line: "M20.25 12a8.25 8.25 0 0 1-14.4 5.5M5.6 21.4v-4.1h4.1",
  peak: "M3.75 12a8.25 8.25 0 0 1 14.4-5.5M18.4 2.6v4.1h-4.1",
  motion: "turn",
  origin: [12, 12],
  moves: "all",
};
export const undoIcon: IconModel = {
  name: "undo",
  line: "M8.75 4.5L3.75 9.5l5 5M3.75 9.5h11.25a5.12 5.12 0 0 1 0 10.25H9",
  motion: "slide",
  moves: "all",
};
export const redoIcon: IconModel = {
  name: "redo",
  line: "M15.25 4.5l5 5-5 5M20.25 9.5H9a5.12 5.12 0 0 0 0 10.25h6",
  motion: "slide",
  moves: "all",
};
export const shareIcon: IconModel = {
  name: "share",
  body: [
    "M7.6 9.5H7A3.25 3.25 0 0 0 3.75 12.75v4.75A3.25 3.25 0 0 0 7 20.75h10a3.25 3.25 0 0 0 3.25-3.25v-4.75A3.25 3.25 0 0 0 17 9.5z",
  ],
  peak: "M12 14.75V3.5M8.1 7.1L12 3.25l3.9 3.85",
  motion: "rise",
};
export const externalLinkIcon: IconModel = {
  name: "external-link",
  line: "M10.25 4.5h-3A3.75 3.75 0 0 0 3.5 8.25v8.5a3.75 3.75 0 0 0 3.75 3.75h8.5a3.75 3.75 0 0 0 3.75-3.75v-3",
  peak: "M14.25 3.5h6.25v6.25M20 4l-8 8",
  motion: "fly",
};
export const linkIcon: IconModel = {
  name: "link",
  line: "M9.25 7.25H7.5a4.75 4.75 0 0 0 0 9.5h1.75M14.75 7.25h1.75a4.75 4.75 0 0 1 0 9.5h-1.75",
  peak: "M8.75 12h6.5",
  motion: "draw",
};
export const unlinkIcon: IconModel = {
  name: "unlink",
  line: "M8.75 7.25H7.5a4.75 4.75 0 0 0 0 9.5h1.25M15.25 7.25h1.25a4.75 4.75 0 0 1 0 9.5h-1.25",
  peak: "M12 3.25v3.25M12 17.5v3.25",
  motion: "draw",
};
export const maximizeIcon: IconModel = {
  name: "maximize",
  line: "M10 20.25H3.75V14M4.25 19.75l5.5-5.5",
  peak: "M14 3.75h6.25V10M19.75 4.25l-5.5 5.5",
  motion: "fly",
};
export const minimizeIcon: IconModel = {
  name: "minimize",
  line: "M3.75 14H10v6.25M9.5 14.5l-5.75 5.75",
  peak: "M20.25 10H14V3.75M14.5 9.5l5.75-5.75",
  motion: "pop",
  origin: [20, 4],
};
export const fullscreenIcon: IconModel = {
  name: "fullscreen",
  line: "M3.5 9V7.25A3.75 3.75 0 0 1 7.25 3.5H9M9 20.5H7.25a3.75 3.75 0 0 1-3.75-3.75V15M20.5 15v1.75a3.75 3.75 0 0 1-3.75 3.75H15",
  peak: "M15 3.5h1.75a3.75 3.75 0 0 1 3.75 3.75V9",
  motion: "pop",
  origin: [12, 12],
};
export const exitFullscreenIcon: IconModel = {
  name: "exit-fullscreen",
  line: "M9 3.5v1.75A3.75 3.75 0 0 1 5.25 9H3.5M9 20.5v-1.75A3.75 3.75 0 0 0 5.25 15H3.5M15 20.5v-1.75A3.75 3.75 0 0 1 18.75 15h1.75",
  peak: "M15 3.5v1.75A3.75 3.75 0 0 0 18.75 9h1.75",
  motion: "pop",
  origin: [21, 3],
};
export const zoomInIcon: IconModel = {
  name: "zoom-in",
  ring: ["M3 10.25a7.25 7.25 0 1 0 14.5 0 7.25 7.25 0 1 0-14.5 0z"],
  line: "M15.5 15.5l5.4 5.4",
  peak: "M10.25 7.4v5.7M7.4 10.25h5.7",
  motion: "pop",
  origin: [10.25, 10.25],
};
export const zoomOutIcon: IconModel = {
  name: "zoom-out",
  ring: ["M3 10.25a7.25 7.25 0 1 0 14.5 0 7.25 7.25 0 1 0-14.5 0z"],
  line: "M15.5 15.5l5.4 5.4",
  peak: "M7.4 10.25h5.7",
  motion: "draw",
};
export const moreHorizontalIcon: IconModel = {
  name: "more-horizontal",
  spots: [
    "M3.25 12a1.75 1.75 0 1 0 3.5 0 1.75 1.75 0 1 0-3.5 0z",
    "M10.25 12a1.75 1.75 0 1 0 3.5 0 1.75 1.75 0 1 0-3.5 0z",
    "M17.25 12a1.75 1.75 0 1 0 3.5 0 1.75 1.75 0 1 0-3.5 0z",
  ],
  motion: "rise",
};
export const moreVerticalIcon: IconModel = {
  name: "more-vertical",
  spots: [
    "M10.25 5a1.75 1.75 0 1 0 3.5 0 1.75 1.75 0 1 0-3.5 0z",
    "M10.25 12a1.75 1.75 0 1 0 3.5 0 1.75 1.75 0 1 0-3.5 0z",
    "M10.25 19a1.75 1.75 0 1 0 3.5 0 1.75 1.75 0 1 0-3.5 0z",
  ],
  motion: "slide",
};
export const menuIcon: IconModel = {
  name: "menu",
  line: "M3.5 6h17M3.5 18h17",
  peak: "M3.5 12h11",
  motion: "slide",
};
export const dragHandleIcon: IconModel = {
  name: "drag-handle",
  spots: [
    "M7.15 5.5a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0z",
    "M7.15 12a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0z",
    "M7.15 18.5a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0z",
    "M13.65 5.5a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0z",
    "M13.65 12a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0z",
    "M13.65 18.5a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0z",
  ],
  motion: "rise",
};
export const settingsIcon: IconModel = {
  name: "settings",
  body: [
    "M12 2.9C13.35 2.9 13.57 4.85 14.81 5.37 16.02 5.88 17.51 4.64 18.43 5.57 19.39 6.52 18.17 8.05 18.68 9.3 19.17 10.51 21.1 10.69 21.1 12 21.1 13.35 19.15 13.57 18.63 14.81 18.12 16.02 19.36 17.51 18.43 18.43 17.48 19.39 15.95 18.17 14.7 18.68 13.49 19.17 13.31 21.1 12 21.1 10.65 21.1 10.43 19.15 9.19 18.63 7.98 18.12 6.49 19.36 5.57 18.43 4.61 17.48 5.83 15.95 5.32 14.7 4.83 13.49 2.9 13.31 2.9 12 2.9 10.65 4.85 10.43 5.37 9.19 5.88 7.98 4.64 6.49 5.57 5.57 6.52 4.61 8.05 5.83 9.3 5.32 10.51 4.83 10.69 2.9 12 2.9z",
  ],
  spots: ["M9.4 12a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0z"],
  motion: "turn",
  origin: [12, 12],
  moves: "all",
};
export const adjustIcon: IconModel = {
  name: "adjust",
  line: "M2.75 7.5h18.5M2.75 16.5h18.5",
  spots: [
    "M11.8 7.5a2.7 2.7 0 1 0 5.4 0 2.7 2.7 0 1 0-5.4 0z",
    "M6.8 16.5a2.7 2.7 0 1 0 5.4 0 2.7 2.7 0 1 0-5.4 0z",
  ],
  motion: "cross",
};
export const loginIcon: IconModel = {
  name: "login",
  line: "M13 3.5h3.75a3.75 3.75 0 0 1 3.75 3.75v9.5a3.75 3.75 0 0 1-3.75 3.75H13",
  peak: "M3.5 12h11M10.5 8l4 4-4 4",
  motion: "slide",
};
export const logoutIcon: IconModel = {
  name: "logout",
  line: "M11 3.5H7.25A3.75 3.75 0 0 0 3.5 7.25v9.5a3.75 3.75 0 0 0 3.75 3.75H11",
  peak: "M9.5 12h11M16.5 8l4 4-4 4",
  motion: "slide",
};
export const pinIcon: IconModel = {
  name: "pin",
  body: [
    "M8.3 2.9h7.4a0.8 0.8 0 0 1 0.8 0.95l-0.95 5.3 2.7 3.2a1.2 1.2 0 0 1-0.9 2H6.65a1.2 1.2 0 0 1-0.9-2l2.7-3.2-0.95-5.3a0.8 0.8 0 0 1 0.8-0.95z",
  ],
  peak: "M12 17.75v3.4",
  motion: "dip",
  moves: "all",
};
export const unpinIcon: IconModel = {
  name: "unpin",
  body: [
    "M8.3 2.9h7.4a0.8 0.8 0 0 1 0.8 0.95l-0.95 5.3 2.7 3.2a1.2 1.2 0 0 1-0.9 2H6.65a1.2 1.2 0 0 1-0.9-2l2.7-3.2-0.95-5.3a0.8 0.8 0 0 1 0.8-0.95z",
  ],
  line: "M12 14.35v6.8",
  peak: "M3.5 3.5l17 17",
  motion: "draw",
};
export const bookmarkIcon: IconModel = {
  name: "bookmark",
  body: [
    "M7 2.9h10a2 2 0 0 1 2 2v14.5a1.2 1.2 0 0 1-1.9 1L12 16.9l-5.1 3.5a1.2 1.2 0 0 1-1.9-1V4.9a2 2 0 0 1 2-2z",
  ],
  peak: "M9 8h6",
  motion: "draw",
};
export const bookmarkOffIcon: IconModel = {
  name: "bookmark-off",
  body: [
    "M7 2.9h10a2 2 0 0 1 2 2v14.5a1.2 1.2 0 0 1-1.9 1L12 16.9l-5.1 3.5a1.2 1.2 0 0 1-1.9-1V4.9a2 2 0 0 1 2-2z",
  ],
  peak: "M3.5 3.5l17 17",
  motion: "draw",
};
export const favoriteIcon: IconModel = {
  name: "favorite",
  spots: [
    "M12 20.4c-0.75 0-1.4-0.35-2-0.85C5.6 16 2.75 13 2.75 9.1a5.1 5.1 0 0 1 9.25-2.9 5.1 5.1 0 0 1 9.25 2.9c0 3.9-2.85 6.9-7.25 10.45-0.6 0.5-1.25 0.85-2 0.85z",
  ],
  motion: "pop",
  origin: [12, 12],
};
export const favoriteOffIcon: IconModel = {
  name: "favorite-off",
  body: [
    "M12 20.4c-0.75 0-1.4-0.35-2-0.85C5.6 16 2.75 13 2.75 9.1a5.1 5.1 0 0 1 9.25-2.9 5.1 5.1 0 0 1 9.25 2.9c0 3.9-2.85 6.9-7.25 10.45-0.6 0.5-1.25 0.85-2 0.85z",
  ],
  peak: "M3.5 3.5l17 17",
  motion: "draw",
};
export const starIcon: IconModel = {
  name: "star",
  spots: [
    "M10.47 4.9A1.7 1.7 0 0 1 13.53 4.9L14.94 7.83A1.02 1.02 0 0 0 15.72 8.4L18.94 8.83A1.7 1.7 0 0 1 19.89 11.75L17.54 13.99A1.02 1.02 0 0 0 17.24 14.91L17.82 18.11A1.7 1.7 0 0 1 15.34 19.91L12.49 18.36A1.02 1.02 0 0 0 11.51 18.36L8.66 19.91A1.7 1.7 0 0 1 6.18 18.11L6.76 14.91A1.02 1.02 0 0 0 6.46 13.99L4.11 11.75A1.7 1.7 0 0 1 5.06 8.83L8.28 8.4A1.02 1.02 0 0 0 9.06 7.83z",
  ],
  motion: "pop",
  origin: [12, 12],
};
export const starHalfIcon: IconModel = {
  name: "star-half",
  body: [
    "M10.47 4.9A1.7 1.7 0 0 1 13.53 4.9L14.94 7.83A1.02 1.02 0 0 0 15.72 8.4L18.94 8.83A1.7 1.7 0 0 1 19.89 11.75L17.54 13.99A1.02 1.02 0 0 0 17.24 14.91L17.82 18.11A1.7 1.7 0 0 1 15.34 19.91L12.49 18.36A1.02 1.02 0 0 0 11.51 18.36L8.66 19.91A1.7 1.7 0 0 1 6.18 18.11L6.76 14.91A1.02 1.02 0 0 0 6.46 13.99L4.11 11.75A1.7 1.7 0 0 1 5.06 8.83L8.28 8.4A1.02 1.02 0 0 0 9.06 7.83z",
  ],
  spots: [
    "M12 3.09A1.87 1.87 0 0 0 10.32 4.15L8.77 7.37A1.12 1.12 0 0 1 7.91 8L4.37 8.47A1.87 1.87 0 0 0 3.32 11.68L5.91 14.14A1.12 1.12 0 0 1 6.24 15.16L5.6 18.68A1.87 1.87 0 0 0 8.33 20.66L11.46 18.95A1.12 1.12 0 0 1 12 18.82z",
  ],
  motion: "pop",
  origin: [12, 12],
};
export const starOffIcon: IconModel = {
  name: "star-off",
  body: [
    "M10.47 4.9A1.7 1.7 0 0 1 13.53 4.9L14.94 7.83A1.02 1.02 0 0 0 15.72 8.4L18.94 8.83A1.7 1.7 0 0 1 19.89 11.75L17.54 13.99A1.02 1.02 0 0 0 17.24 14.91L17.82 18.11A1.7 1.7 0 0 1 15.34 19.91L12.49 18.36A1.02 1.02 0 0 0 11.51 18.36L8.66 19.91A1.7 1.7 0 0 1 6.18 18.11L6.76 14.91A1.02 1.02 0 0 0 6.46 13.99L4.11 11.75A1.7 1.7 0 0 1 5.06 8.83L8.28 8.4A1.02 1.02 0 0 0 9.06 7.83z",
  ],
  peak: "M3.5 3.5l17 17",
  motion: "draw",
};
export const flagIcon: IconModel = {
  name: "flag",
  line: "M4.5 21.25V2.75",
  spots: [
    "M8.2 4h10.3a1.25 1.25 0 0 1 1 2L17.6 8.6l1.9 2.6a1.25 1.25 0 0 1-1 2H8.2a0.7 0.7 0 0 1-0.7-0.7V4.7a0.7 0.7 0 0 1 0.7-0.7z",
  ],
  motion: "wave",
  origin: [7.5, 8.6],
};
export const tagIcon: IconModel = {
  name: "tag",
  body: [
    "M3 5.85A2.6 2.6 0 0 1 5.6 3.25L11.94 3.25A1.6 1.6 0 0 1 13.07 3.72L20.09 10.7A2.4 2.4 0 0 1 20.1 14.1L14.08 20.12A2.4 2.4 0 0 1 10.7 20.14L3.48 13.07A1.6 1.6 0 0 1 3 11.93z",
  ],
  spots: ["M6.3 8.2a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0z"],
  motion: "swing",
  origin: [8, 8.2],
  moves: "all",
};
export const visibleIcon: IconModel = {
  name: "visible",
  body: [
    "M3.1 13.1a2.4 2.4 0 0 1 0-2.2C5 7.2 8.2 4.9 12 4.9s7 2.3 8.9 6a2.4 2.4 0 0 1 0 2.2c-1.9 3.7-5.1 6-8.9 6s-7-2.3-8.9-6z",
  ],
  spots: ["M9.4 12a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0z"],
  motion: "pop",
  origin: [12, 12],
};
export const hiddenIcon: IconModel = {
  name: "hidden",
  body: [
    "M3.1 13.1a2.4 2.4 0 0 1 0-2.2C5 7.2 8.2 4.9 12 4.9s7 2.3 8.9 6a2.4 2.4 0 0 1 0 2.2c-1.9 3.7-5.1 6-8.9 6s-7-2.3-8.9-6z",
  ],
  peak: "M3.5 3.5l17 17",
  motion: "draw",
};
export const chevronUpIcon: IconModel = {
  name: "chevron-up",
  line: "M5 15.5l7-7 7 7",
  motion: "rise",
  moves: "all",
};
export const chevronDownIcon: IconModel = {
  name: "chevron-down",
  line: "M5 8.5l7 7 7-7",
  motion: "dip",
  moves: "all",
};
export const chevronLeftIcon: IconModel = {
  name: "chevron-left",
  line: "M15.5 5l-7 7 7 7",
  motion: "slide",
  moves: "all",
};
export const chevronRightIcon: IconModel = {
  name: "chevron-right",
  line: "M8.5 5l7 7-7 7",
  motion: "slide",
  moves: "all",
};
export const chevronsLeftIcon: IconModel = {
  name: "chevrons-left",
  line: "M19 5.5L12.5 12l6.5 6.5",
  peak: "M11.5 5.5L5 12l6.5 6.5",
  motion: "slide",
};
export const chevronsRightIcon: IconModel = {
  name: "chevrons-right",
  line: "M5 5.5l6.5 6.5L5 18.5",
  peak: "M12.5 5.5L19 12l-6.5 6.5",
  motion: "slide",
};
export const chevronsUpDownIcon: IconModel = {
  name: "chevrons-up-down",
  line: "M7 9l5-5 5 5M7 15l5 5 5-5",
  motion: "pop",
  origin: [12, 12],
  moves: "all",
};
export const arrowUpIcon: IconModel = {
  name: "arrow-up",
  line: "M12 20V4M5 11l7-7 7 7",
  motion: "rise",
  moves: "all",
};
export const arrowDownIcon: IconModel = {
  name: "arrow-down",
  line: "M12 4v16M5 13l7 7 7-7",
  motion: "dip",
  moves: "all",
};
export const arrowLeftIcon: IconModel = {
  name: "arrow-left",
  line: "M20 12H4M11 5l-7 7 7 7",
  motion: "slide",
  moves: "all",
};
export const arrowRightIcon: IconModel = {
  name: "arrow-right",
  line: "M4 12h16M13 5l7 7-7 7",
  motion: "slide",
  moves: "all",
};
export const arrowUpRightIcon: IconModel = {
  name: "arrow-up-right",
  line: "M6 18L18 6M8.5 6H18v9.5",
  motion: "fly",
  moves: "all",
};
export const caretDownIcon: IconModel = {
  name: "caret-down",
  spots: [
    "M6.52 10.59A1.6 1.6 0 0 1 7.78 8L16.22 8A1.6 1.6 0 0 1 17.48 10.59L13.26 15.99A1.6 1.6 0 0 1 10.74 15.99z",
  ],
  motion: "dip",
};
export const caretRightIcon: IconModel = {
  name: "caret-right",
  spots: [
    "M8 7.78A1.6 1.6 0 0 1 10.59 6.52L15.99 10.74A1.6 1.6 0 0 1 15.99 13.26L10.59 17.48A1.6 1.6 0 0 1 8 16.22z",
  ],
  motion: "slide",
};
export const cornerDownLeftIcon: IconModel = {
  name: "corner-down-left",
  line: "M20 4.25v6a4.5 4.5 0 0 1-4.5 4.5H4M9 9.75l-5 5 5 5",
  motion: "slide",
  moves: "all",
};
export const homeIcon: IconModel = {
  name: "home",
  body: [
    "M3.25 11.6a3.2 3.2 0 0 1 1.1-2.4L10 4.2a3 3 0 0 1 4 0l5.65 5a3.2 3.2 0 0 1 1.1 2.4V17.5a3.25 3.25 0 0 1-3.25 3.25h-11a3.25 3.25 0 0 1-3.25-3.25z",
  ],
  peak: "M9.5 16.4h5",
  motion: "draw",
};
export const infoIcon: IconModel = {
  name: "info",
  body: ["M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z"],
  spots: ["M10.7 7.7a1.3 1.3 0 1 0 2.6 0 1.3 1.3 0 1 0-2.6 0z"],
  peak: "M12 11.4v5.1",
  motion: "rise",
};
export const successIcon: IconModel = {
  name: "success",
  body: ["M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z"],
  peak: "M7.9 12.4l2.9 2.9 5.4-6.1",
  motion: "draw",
};
export const warningIcon: IconModel = {
  name: "warning",
  body: [
    "M9.39 5.17A3 3 0 0 1 14.61 5.17L20.84 16.11A3 3 0 0 1 18.24 20.6L5.76 20.6A3 3 0 0 1 3.16 16.11z",
  ],
  spots: ["M10.75 16.7a1.25 1.25 0 1 0 2.5 0 1.25 1.25 0 1 0-2.5 0z"],
  peak: "M12 9.4v3.9",
  motion: "rise",
};
export const errorIcon: IconModel = {
  name: "error",
  body: [
    "M7.37 3.13A1.8 1.8 0 0 1 8.65 2.6L15.35 2.6A1.8 1.8 0 0 1 16.63 3.13L20.87 7.37A1.8 1.8 0 0 1 21.4 8.65L21.4 15.35A1.8 1.8 0 0 1 20.87 16.63L16.63 20.87A1.8 1.8 0 0 1 15.35 21.4L8.65 21.4A1.8 1.8 0 0 1 7.37 20.87L3.13 16.63A1.8 1.8 0 0 1 2.6 15.35L2.6 8.65A1.8 1.8 0 0 1 3.13 7.37z",
  ],
  spots: ["M10.7 16.4a1.3 1.3 0 1 0 2.6 0 1.3 1.3 0 1 0-2.6 0z"],
  peak: "M12 7.5v5.2",
  motion: "rise",
};
export const helpIcon: IconModel = {
  name: "help",
  body: ["M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z"],
  spots: ["M10.8 16.9a1.2 1.2 0 1 0 2.4 0 1.2 1.2 0 1 0-2.4 0z"],
  peak: "M9.3 9.5a2.75 2.75 0 1 1 4.1 2.4c-0.9 0.5-1.4 1-1.4 1.9",
  motion: "rise",
};
export const helpCenterIcon: IconModel = {
  name: "help-center",
  body: ["M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z"],
  detail: "M5.46 5.46l2 2M18.54 5.46l-2 2M5.46 18.54l2-2M18.54 18.54l-2-2",
  spots: ["M8.7 12a3.3 3.3 0 1 0 6.6 0 3.3 3.3 0 1 0-6.6 0z"],
  motion: "pop",
  origin: [12, 12],
};
export const loadingIcon: IconModel = {
  name: "loading",
  peak: "M12 3A9 9 0 1 1 3 12",
  motion: "turn",
  origin: [12, 12],
  moves: "all",
};
export const pendingIcon: IconModel = {
  name: "pending",
  line: "M8.09 20.38A9.25 9.25 0 0 1 6.18 19.19M3.99 16.63A9.25 9.25 0 0 1 3.11 14.55M2.79 11.19A9.25 9.25 0 0 1 3.25 8.99M4.91 6.05A9.25 9.25 0 0 1 6.56 4.52",
  peak: "M12 2.75A9.25 9.25 0 0 1 12 21.25M12 7.5v4.75l3 1.9",
  motion: "draw",
};
export const blockedIcon: IconModel = {
  name: "blocked",
  body: ["M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z"],
  peak: "M8 8l8 8",
  motion: "draw",
};
export const circleIcon: IconModel = {
  name: "circle",
  body: ["M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z"],
  motion: "pop",
  origin: [12, 12],
  moves: "all",
};
export const circleDashedIcon: IconModel = {
  name: "circle-dashed",
  line: "M10.55 2.86A9.25 9.25 0 0 1 13.45 2.86M17.44 4.52A9.25 9.25 0 0 1 19.48 6.56M21.14 10.55A9.25 9.25 0 0 1 21.14 13.45M19.48 17.44A9.25 9.25 0 0 1 17.44 19.48M13.45 21.14A9.25 9.25 0 0 1 10.55 21.14M6.56 19.48A9.25 9.25 0 0 1 4.52 17.44M2.86 13.45A9.25 9.25 0 0 1 2.86 10.55M4.52 6.56A9.25 9.25 0 0 1 6.56 4.52",
  motion: "turn",
  origin: [12, 12],
  moves: "all",
};
export const circleDotIcon: IconModel = {
  name: "circle-dot",
  body: ["M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z"],
  spots: ["M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0z"],
  motion: "pop",
  origin: [12, 12],
};
export const squareIcon: IconModel = {
  name: "square",
  body: [
    "M7.5 3.25h9a4.25 4.25 0 0 1 4.25 4.25v9a4.25 4.25 0 0 1-4.25 4.25h-9a4.25 4.25 0 0 1-4.25-4.25v-9a4.25 4.25 0 0 1 4.25-4.25z",
  ],
  motion: "pop",
  origin: [12, 12],
  moves: "all",
};
export const checkboxIcon: IconModel = {
  name: "checkbox",
  body: [
    "M7.5 3.25h9a4.25 4.25 0 0 1 4.25 4.25v9a4.25 4.25 0 0 1-4.25 4.25h-9a4.25 4.25 0 0 1-4.25-4.25v-9a4.25 4.25 0 0 1 4.25-4.25z",
  ],
  peak: "M7.9 12.4l2.9 2.9 5.4-6.1",
  motion: "draw",
};
export const listIcon: IconModel = {
  name: "list",
  line: "M9.25 5.5h11.5M9.25 12h11.5M9.25 18.5h11.5",
  spots: [
    "M3.1 5.5a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0z",
    "M3.1 12a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0z",
    "M3.1 18.5a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0z",
  ],
  motion: "slide",
};
export const gridIcon: IconModel = {
  name: "grid",
  body: [
    "M5.45 3.25h2.6a2.2 2.2 0 0 1 2.2 2.2v2.6a2.2 2.2 0 0 1-2.2 2.2h-2.6a2.2 2.2 0 0 1-2.2-2.2v-2.6a2.2 2.2 0 0 1 2.2-2.2z",
    "M5.45 13.75h2.6a2.2 2.2 0 0 1 2.2 2.2v2.6a2.2 2.2 0 0 1-2.2 2.2h-2.6a2.2 2.2 0 0 1-2.2-2.2v-2.6a2.2 2.2 0 0 1 2.2-2.2z",
    "M15.95 13.75h2.6a2.2 2.2 0 0 1 2.2 2.2v2.6a2.2 2.2 0 0 1-2.2 2.2h-2.6a2.2 2.2 0 0 1-2.2-2.2v-2.6a2.2 2.2 0 0 1 2.2-2.2z",
  ],
  spots: [
    "M15.95 3.25h2.6a2.2 2.2 0 0 1 2.2 2.2v2.6a2.2 2.2 0 0 1-2.2 2.2h-2.6a2.2 2.2 0 0 1-2.2-2.2v-2.6a2.2 2.2 0 0 1 2.2-2.2z",
  ],
  motion: "pop",
  origin: [17.25, 6.75],
};
export const sidebarIcon: IconModel = {
  name: "sidebar",
  body: ["M6.75 3.75h10.5a4 4 0 0 1 4 4v8.5a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-8.5a4 4 0 0 1 4-4z"],
  spots: [
    "M7.15 6.75h0.7a1.4 1.4 0 0 1 1.4 1.4v7.7a1.4 1.4 0 0 1-1.4 1.4h-0.7a1.4 1.4 0 0 1-1.4-1.4v-7.7a1.4 1.4 0 0 1 1.4-1.4z",
  ],
  motion: "slide",
};
export const sidebarRightIcon: IconModel = {
  name: "sidebar-right",
  body: ["M6.75 3.75h10.5a4 4 0 0 1 4 4v8.5a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-8.5a4 4 0 0 1 4-4z"],
  spots: [
    "M16.15 6.75h0.7a1.4 1.4 0 0 1 1.4 1.4v7.7a1.4 1.4 0 0 1-1.4 1.4h-0.7a1.4 1.4 0 0 1-1.4-1.4v-7.7a1.4 1.4 0 0 1 1.4-1.4z",
  ],
  motion: "slide",
};
export const columnsIcon: IconModel = {
  name: "columns",
  body: [
    "M5.85 3.5h1.8a2.6 2.6 0 0 1 2.6 2.6v11.8a2.6 2.6 0 0 1-2.6 2.6h-1.8a2.6 2.6 0 0 1-2.6-2.6v-11.8a2.6 2.6 0 0 1 2.6-2.6z",
  ],
  spots: [
    "M16.35 3.5h1.8a2.6 2.6 0 0 1 2.6 2.6v11.8a2.6 2.6 0 0 1-2.6 2.6h-1.8a2.6 2.6 0 0 1-2.6-2.6v-11.8a2.6 2.6 0 0 1 2.6-2.6z",
  ],
  motion: "slide",
};
export const notificationIcon: IconModel = {
  name: "notification",
  body: [
    "M12 3.25a6.25 6.25 0 0 1 6.25 6.25c0 3.4 0.9 5 1.75 6.2a1.15 1.15 0 0 1-0.95 1.8H4.95a1.15 1.15 0 0 1-0.95-1.8c0.85-1.2 1.75-2.8 1.75-6.2A6.25 6.25 0 0 1 12 3.25z",
  ],
  line: "M10 20.75h4",
  spots: ["M14.75 5.75a3 3 0 1 0 6 0 3 3 0 1 0-6 0z"],
  motion: "swing",
  origin: [12, 3.25],
  moves: "all",
};
export const notificationOffIcon: IconModel = {
  name: "notification-off",
  body: [
    "M12 3a6.4 6.4 0 0 1 6.4 6.4c0 3.4 0.9 5.1 1.75 6.3a1.15 1.15 0 0 1-0.95 1.8H4.8a1.15 1.15 0 0 1-0.95-1.8c0.85-1.2 1.75-2.9 1.75-6.3A6.4 6.4 0 0 1 12 3z",
  ],
  line: "M10 20.9h4",
  peak: "M3.5 3.5l17 17",
  motion: "draw",
};
export const commandIcon: IconModel = {
  name: "command",
  line: "M9 6.1A2.95 2.95 0 1 0 6.05 9h11.9A2.95 2.95 0 1 0 15 6.05v11.9A2.95 2.95 0 1 0 17.95 15H6.05A2.95 2.95 0 1 0 9 17.95z",
  motion: "pop",
  origin: [12, 12],
  moves: "all",
};
export const swapIcon: IconModel = {
  name: "swap",
  line: "M4 7.75h15.75M16 4l3.75 3.75L16 11.5",
  peak: "M20 16.25H4.25M8 12.5l-3.75 3.75L8 20",
  motion: "slide",
};
export const importIcon: IconModel = {
  name: "import",
  body: [
    "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
  ],
  peak: "M2.75 14h9.25M8.5 10.25L12.25 14 8.5 17.75",
  motion: "slide",
};
export const exportIcon: IconModel = {
  name: "export",
  body: [
    "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
  ],
  peak: "M11.75 14h9.25M17.5 10.25L21.25 14l-3.75 3.75",
  motion: "slide",
};
export const editIcon: IconModel = {
  name: "edit",
  line: "M13.75 20.75h7",
  spots: [
    "M14.6 4.1a2.6 2.6 0 0 1 3.7 0l0.95 0.95a2.6 2.6 0 0 1 0 3.7L9.2 18.8a3 3 0 0 1-1.35 0.78l-3.4 0.82a1.1 1.1 0 0 1-1.33-1.33l0.82-3.4a3 3 0 0 1 0.78-1.35z",
  ],
  motion: "slide",
};
export const deleteIcon: IconModel = {
  name: "delete",
  body: ["M5.4 9.4h13.2l-0.75 8.7a3 3 0 0 1-3 2.75h-5.7a3 3 0 0 1-3-2.75z"],
  detail: "M10 13v4M14 13v4",
  peak: "M3.75 6.25h16.5M8.6 6.25l0.35-1.5a2 2 0 0 1 1.95-1.5h2.2a2 2 0 0 1 1.95 1.5l0.35 1.5",
  motion: "lid",
  origin: [3.75, 6.25],
};
export const copyIcon: IconModel = {
  name: "copy",
  body: ["M6.25 3.25h5.5a3 3 0 0 1 3 3v5.5a3 3 0 0 1-3 3h-5.5a3 3 0 0 1-3-3v-5.5a3 3 0 0 1 3-3z"],
  spots: [
    "M12.5 9.5h5.25a3 3 0 0 1 3 3v5.25a3 3 0 0 1-3 3h-5.25a3 3 0 0 1-3-3v-5.25a3 3 0 0 1 3-3z",
  ],
  motion: "pop",
  origin: [15, 15],
};
export const copiedIcon: IconModel = {
  name: "copied",
  body: [
    "M12.5 9.5h5.25a3 3 0 0 1 3 3v5.25a3 3 0 0 1-3 3h-5.25a3 3 0 0 1-3-3v-5.25a3 3 0 0 1 3-3z",
  ],
  line: "M6 14.75a2.75 2.75 0 0 1-2.75-2.75V6A2.75 2.75 0 0 1 6 3.25h6A2.75 2.75 0 0 1 14.75 6",
  peak: "M12.8 15.3l1.8 1.8 2.9-3.3",
  motion: "draw",
};
export const cutIcon: IconModel = {
  name: "cut",
  line: "M3.25 6.25a2.75 2.75 0 1 0 5.5 0 2.75 2.75 0 1 0 -5.5 0zM3.25 17.75a2.75 2.75 0 1 0 5.5 0 2.75 2.75 0 1 0 -5.5 0zM8.3 7.75L20.5 17.5",
  peak: "M8.3 16.25L20.5 6.5",
  motion: "sweep",
  origin: [6, 17.75],
};
export const pasteIcon: IconModel = {
  name: "paste",
  body: [
    "M8 4.25h8a3.75 3.75 0 0 1 3.75 3.75v9.25a3.75 3.75 0 0 1-3.75 3.75h-8a3.75 3.75 0 0 1-3.75-3.75v-9.25a3.75 3.75 0 0 1 3.75-3.75z",
  ],
  spots: [
    "M9.95 2.4h4.1a1.7 1.7 0 0 1 1.7 1.7v0.8a1.7 1.7 0 0 1-1.7 1.7h-4.1a1.7 1.7 0 0 1-1.7-1.7v-0.8a1.7 1.7 0 0 1 1.7-1.7z",
  ],
  motion: "dip",
};
export const saveIcon: IconModel = {
  name: "save",
  body: [
    "M7 3.25h7.9a3.75 3.75 0 0 1 2.65 1.1l2.1 2.1a3.75 3.75 0 0 1 1.1 2.65V17A3.75 3.75 0 0 1 17 20.75H7A3.75 3.75 0 0 1 3.25 17V7A3.75 3.75 0 0 1 7 3.25z",
  ],
  detail: "M8 7.25h5",
  spots: ["M9.6 14.6a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 1 0-4.8 0z"],
  motion: "pop",
  origin: [12, 14.6],
};
export const downloadIcon: IconModel = {
  name: "download",
  line: "M3.75 15.75v1.5a3.25 3.25 0 0 0 3.25 3.25h10a3.25 3.25 0 0 0 3.25-3.25v-1.5",
  peak: "M12 3.25v11M7.6 9.95l4.4 4.4 4.4-4.4",
  motion: "dip",
};
export const uploadIcon: IconModel = {
  name: "upload",
  line: "M3.75 15.75v1.5a3.25 3.25 0 0 0 3.25 3.25h10a3.25 3.25 0 0 0 3.25-3.25v-1.5",
  peak: "M12 14.35V3.35M7.6 7.75L12 3.35l4.4 4.4",
  motion: "rise",
};
export const attachIcon: IconModel = {
  name: "attach",
  line: "M19.9 11.2l-7.9 7.9a5 5 0 0 1-7.07-7.07l8.1-8.1a3.35 3.35 0 0 1 4.74 4.74l-8 8a1.7 1.7 0 0 1-2.4-2.4l7.1-7.1",
  motion: "swing",
  origin: [16.5, 4],
  moves: "all",
};
export const printIcon: IconModel = {
  name: "print",
  body: [
    "M9.25 3.25h5.5a2.25 2.25 0 0 1 2.25 2.25v2.75h-10v-2.75a2.25 2.25 0 0 1 2.25-2.25z",
    "M5.75 8.25h12.5a3 3 0 0 1 3 3v3a3 3 0 0 1-3 3h-12.5a3 3 0 0 1-3-3v-3a3 3 0 0 1 3-3z",
  ],
  spots: [
    "M9.25 13.75h5.5a1.75 1.75 0 0 1 1.75 1.75v3.5a1.75 1.75 0 0 1-1.75 1.75h-5.5a1.75 1.75 0 0 1-1.75-1.75v-3.5a1.75 1.75 0 0 1 1.75-1.75z",
  ],
  motion: "dip",
};
export const archiveIcon: IconModel = {
  name: "archive",
  body: [
    "M4.75 3.5h14.5a2 2 0 0 1 2 2v1.25a2 2 0 0 1-2 2h-14.5a2 2 0 0 1-2-2v-1.25a2 2 0 0 1 2-2z",
    "M4.5 8.75h15v8.25a3.5 3.5 0 0 1-3.5 3.5H8A3.5 3.5 0 0 1 4.5 17z",
  ],
  peak: "M9.75 13.25h4.5",
  motion: "draw",
};
export const folderIcon: IconModel = {
  name: "folder",
  body: [
    "M2.75 7.5a3.25 3.25 0 0 1 3.25-3.25h2.9a3 3 0 0 1 2.2 0.95l1 1.1a3 3 0 0 0 2.2 0.95H18A3.25 3.25 0 0 1 21.25 10.5v6A3.25 3.25 0 0 1 18 19.75H6A3.25 3.25 0 0 1 2.75 16.5z",
  ],
  peak: "M7 15.5h4.5",
  motion: "draw",
};
export const folderOpenIcon: IconModel = {
  name: "folder-open",
  line: "M4.6 19.3a3 3 0 0 1-1.85-2.8V7.25A3 3 0 0 1 5.75 4.25h3.1a3 3 0 0 1 2.2 0.95l1 1.1a3 3 0 0 0 2.2 0.95h2.5a3 3 0 0 1 3 3",
  spots: [
    "M6.53 12.33A1.8 1.8 0 0 1 8.18 11.25L19.88 11.25A1.8 1.8 0 0 1 21.54 13.75L19.36 18.9A1.8 1.8 0 0 1 17.71 20L5.94 20A1.8 1.8 0 0 1 4.29 17.48z",
  ],
  motion: "dip",
};
export const folderAddIcon: IconModel = {
  name: "folder-add",
  body: [
    "M2.75 7.5a3.25 3.25 0 0 1 3.25-3.25h2.9a3 3 0 0 1 2.2 0.95l1 1.1a3 3 0 0 0 2.2 0.95H18A3.25 3.25 0 0 1 21.25 10.5v6A3.25 3.25 0 0 1 18 19.75H6A3.25 3.25 0 0 1 2.75 16.5z",
  ],
  peak: "M18 14.5v6.2M14.9 17.6h6.2",
  motion: "pop",
  origin: [18, 17.6],
};
export const fileIcon: IconModel = {
  name: "file",
  body: [
    "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
  ],
  motion: "rise",
  moves: "all",
};
export const documentIcon: IconModel = {
  name: "document",
  body: [
    "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
  ],
  peak: "M8.5 12h7M8.5 16h4",
  motion: "draw",
};
export const fileCodeIcon: IconModel = {
  name: "file-code",
  body: [
    "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
  ],
  peak: "M10.25 11.25L8 13.6l2.25 2.35M13.75 11.25L16 13.6l-2.25 2.35",
  motion: "draw",
};
export const fileZipIcon: IconModel = {
  name: "file-zip",
  body: [
    "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
  ],
  peak: "M12 7.75v1M12 11.75v1M12 15.75v1.25",
  motion: "draw",
};
export const boldIcon: IconModel = {
  name: "bold",
  line: "M7 4.25h5.75a3.8 3.8 0 0 1 0 7.6H7zM7 11.85h6.75a3.95 3.95 0 0 1 0 7.9H7z",
  motion: "pop",
  origin: [12, 12],
  moves: "all",
};
export const italicIcon: IconModel = {
  name: "italic",
  line: "M10.25 4.25h7M6.75 19.75h7M13.9 4.25l-3.8 15.5",
  motion: "slide",
  moves: "all",
};
export const underlineIcon: IconModel = {
  name: "underline",
  line: "M7 3.5v6.75a5 5 0 0 0 10 0V3.5",
  peak: "M5.5 20h13",
  motion: "draw",
};
export const strikethroughIcon: IconModel = {
  name: "strikethrough",
  line: "M16.7 7.2c-0.7-1.9-2.4-2.95-4.7-2.95-2.75 0-4.75 1.35-4.75 3.6M7 16.4c0.6 2.1 2.45 3.35 5 3.35 2.95 0 5-1.5 5-3.8",
  peak: "M3.5 12h17",
  motion: "draw",
};
export const headingIcon: IconModel = {
  name: "heading",
  line: "M6 4.25v15.5M18 4.25v15.5M6 12h12",
  motion: "pop",
  origin: [12, 12],
  moves: "all",
};
export const typographyIcon: IconModel = {
  name: "typography",
  line: "M4.75 19.5L12 4.25l7.25 15.25",
  peak: "M10.7 14.6h2.6",
  motion: "draw",
};
export const textSizeIcon: IconModel = {
  name: "text-size",
  line: "M3 7V4.75h11.5V7M8.75 4.75v14.75M6.75 19.5h4",
  peak: "M14.25 12.25h6.75M17.6 12.25v7.25",
  motion: "pop",
  origin: [17.6, 19.5],
};
export const alignLeftIcon: IconModel = {
  name: "align-left",
  line: "M3.5 4.5h17M3.5 14.5h17",
  peak: "M3.5 9.5h9.5M3.5 19.5h9.5",
  motion: "slide",
};
export const alignCenterIcon: IconModel = {
  name: "align-center",
  line: "M3.5 4.5h17M3.5 14.5h17",
  peak: "M7.25 9.5h9.5M7.25 19.5h9.5",
  motion: "draw",
};
export const alignRightIcon: IconModel = {
  name: "align-right",
  line: "M3.5 4.5h17M3.5 14.5h17",
  peak: "M11 9.5h9.5M11 19.5h9.5",
  motion: "draw",
};
export const alignJustifiedIcon: IconModel = {
  name: "align-justified",
  line: "M3.5 4.5h17M3.5 14.5h17",
  peak: "M3.5 9.5h17M3.5 19.5h17",
  motion: "draw",
};
export const indentIncreaseIcon: IconModel = {
  name: "indent-increase",
  line: "M3.5 5h17M12 12h8.5M3.5 19h17",
  peak: "M3.75 9l3 3-3 3",
  motion: "slide",
};
export const indentDecreaseIcon: IconModel = {
  name: "indent-decrease",
  line: "M3.5 5h17M12 12h8.5M3.5 19h17",
  peak: "M6.75 9l-3 3 3 3",
  motion: "slide",
};
export const listNumbersIcon: IconModel = {
  name: "list-numbers",
  line: "M11.5 7h9M11.5 17h9",
  peak: "M3.75 5.3L5.5 4v6M3.6 15.5a1.6 1.6 0 1 1 2.75 1.15L3.6 20h3.2",
  motion: "draw",
};
export const quoteIcon: IconModel = {
  name: "quote",
  body: [
    "M3 8a2.25 2.25 0 0 1 2.25-2.25H7.75A2.25 2.25 0 0 1 10 8v4.25a6 6 0 0 1-4.7 5.85 0.8 0.8 0 0 1-0.95-0.8V13.5H4.5A1.5 1.5 0 0 1 3 12z",
  ],
  spots: [
    "M14 8a2.25 2.25 0 0 1 2.25-2.25H18.75A2.25 2.25 0 0 1 21 8v4.25a6 6 0 0 1-4.7 5.85 0.8 0.8 0 0 1-0.95-0.8V13.5H15.5A1.5 1.5 0 0 1 14 12z",
  ],
  motion: "pop",
  origin: [17.5, 12],
};
export const notesIcon: IconModel = {
  name: "notes",
  body: [
    "M7 3.25h10A3.75 3.75 0 0 1 20.75 7v7.1a2 2 0 0 1-0.6 1.4l-4.65 4.65a2 2 0 0 1-1.4 0.6H7A3.75 3.75 0 0 1 3.25 17V7A3.75 3.75 0 0 1 7 3.25z",
  ],
  peak: "M8 8.5h8M8 12.75h3.75",
  motion: "draw",
};
export const bookIcon: IconModel = {
  name: "book",
  body: [
    "M12 6.2c-1.9-1.5-4.6-2.2-8-2.2a1.25 1.25 0 0 0-1.25 1.25v11.5A1.25 1.25 0 0 0 4 18c3.4 0 6.1 0.7 8 2.2z",
    "M12 6.2c1.9-1.5 4.6-2.2 8-2.2a1.25 1.25 0 0 1 1.25 1.25v11.5A1.25 1.25 0 0 1 20 18c-3.4 0-6.1 0.7-8 2.2z",
  ],
  peak: "M15.4 9.5c0.75-0.25 1.6-0.45 2.5-0.55M15.4 13.4c0.75-0.25 1.6-0.45 2.5-0.55",
  motion: "draw",
};
export const newsIcon: IconModel = {
  name: "news",
  body: ["M6.75 4h10.5a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-8a4 4 0 0 1 4-4z"],
  detail: "M14 8.5h3.75M14 12h3.75M6.5 16.25h11.25",
  spots: [
    "M7.4 7.35h1.9a1.3 1.3 0 0 1 1.3 1.3v1.5a1.3 1.3 0 0 1-1.3 1.3h-1.9a1.3 1.3 0 0 1-1.3-1.3v-1.5a1.3 1.3 0 0 1 1.3-1.3z",
  ],
  motion: "pop",
  origin: [8.3, 9.4],
};
export const clipboardListIcon: IconModel = {
  name: "clipboard-list",
  body: [
    "M8 3.5h8a3.75 3.75 0 0 1 3.75 3.75v10a3.75 3.75 0 0 1-3.75 3.75h-8a3.75 3.75 0 0 1-3.75-3.75v-10a3.75 3.75 0 0 1 3.75-3.75z",
  ],
  detail: "M9.75 7h4.5",
  peak: "M8.25 11.75h7.5M8.25 16h4",
  motion: "draw",
};
export const cropIcon: IconModel = {
  name: "crop",
  line: "M7 2.75V14a3 3 0 0 0 3 3h11.25",
  peak: "M2.75 7H14a3 3 0 0 1 3 3v11.25",
  motion: "pop",
  origin: [12, 12],
};
export const rotateIcon: IconModel = {
  name: "rotate",
  body: [
    "M5.8 11.75h3.65a2.8 2.8 0 0 1 2.8 2.8v3.65a2.8 2.8 0 0 1-2.8 2.8h-3.65a2.8 2.8 0 0 1-2.8-2.8v-3.65a2.8 2.8 0 0 1 2.8-2.8z",
  ],
  peak: "M9.5 4h2.75a6 6 0 0 1 6 6v3.75M15 10.75l3.25 3.25 3.25-3.25",
  motion: "draw",
};
export const paletteIcon: IconModel = {
  name: "palette",
  body: [
    "M12 2.75a9.25 9.25 0 0 0 0 18.5c1.55 0 2.4-1 2.4-2.15 0-1.35-1-1.75-1-2.95 0-1.15 0.95-1.9 2.2-1.9h2.2a3.45 3.45 0 0 0 3.45-3.6c0-4.55-4.1-7.9-9.25-7.9z",
  ],
  spots: [
    "M5.95 11.6a1.45 1.45 0 1 0 2.9 0 1.45 1.45 0 1 0-2.9 0z",
    "M8.65 7.5a1.45 1.45 0 1 0 2.9 0 1.45 1.45 0 1 0-2.9 0z",
    "M13.45 7.6a1.45 1.45 0 1 0 2.9 0 1.45 1.45 0 1 0-2.9 0z",
  ],
  motion: "rise",
};
export const themeIcon: IconModel = {
  name: "theme",
  body: [
    "M5.45 3h9.6a2.2 2.2 0 0 1 2.2 2.2v1.35a2.2 2.2 0 0 1-2.2 2.2h-9.6a2.2 2.2 0 0 1-2.2-2.2v-1.35a2.2 2.2 0 0 1 2.2-2.2z",
  ],
  line: "M17.25 5.9h1.25a2 2 0 0 1 2 2v1.25a2 2 0 0 1-2 2h-5.25a1.25 1.25 0 0 0-1.25 1.1",
  spots: [
    "M11.55 15.25h0.9a1.4 1.4 0 0 1 1.4 1.4v2.8a1.4 1.4 0 0 1-1.4 1.4h-0.9a1.4 1.4 0 0 1-1.4-1.4v-2.8a1.4 1.4 0 0 1 1.4-1.4z",
  ],
  motion: "dip",
};
export const contrastIcon: IconModel = {
  name: "contrast",
  body: ["M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z"],
  spots: ["M12.4 6.3a0.9 0.9 0 0 1 1-0.9 6.75 6.75 0 0 1 0 13.2 0.9 0.9 0 0 1-1-0.9z"],
  motion: "pop",
  origin: [14, 12],
};
export const templateIcon: IconModel = {
  name: "template",
  body: [
    "M5.65 3.25h12.7a2.4 2.4 0 0 1 2.4 2.4v1.2a2.4 2.4 0 0 1-2.4 2.4h-12.7a2.4 2.4 0 0 1-2.4-2.4v-1.2a2.4 2.4 0 0 1 2.4-2.4z",
    "M5.45 12.75h2.6a2.2 2.2 0 0 1 2.2 2.2v3.6a2.2 2.2 0 0 1-2.2 2.2h-2.6a2.2 2.2 0 0 1-2.2-2.2v-3.6a2.2 2.2 0 0 1 2.2-2.2z",
  ],
  spots: [
    "M15.95 12.75h2.6a2.2 2.2 0 0 1 2.2 2.2v3.6a2.2 2.2 0 0 1-2.2 2.2h-2.6a2.2 2.2 0 0 1-2.2-2.2v-3.6a2.2 2.2 0 0 1 2.2-2.2z",
  ],
  motion: "pop",
  origin: [17.25, 16.75],
};
export const signatureIcon: IconModel = {
  name: "signature",
  line: "M3 20.25h18",
  peak: "M3.5 15c3.4-1.9 7-7.4 6.1-9.9-0.75-1.9-3.1 0.4-2.75 4.6 0.3 3.7 2.1 6.1 3.7 5.1 1.3-0.8 1.5-3.1 2.7-3.1s0.6 2.7 2.1 2.7c1.3 0 2-1 5.1-1",
  motion: "draw",
};
export const draftIcon: IconModel = {
  name: "draft",
  body: [
    "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
  ],
  peak: "M8.75 14.9c1-2 2.1-2 2.7-0.7s1.7 1.3 3.7-0.6",
  motion: "draw",
};
export const commentResolvedIcon: IconModel = {
  name: "comment-resolved",
  body: [
    "M12 3.5c5.1 0 9.25 3.45 9.25 7.9S17.1 19.3 12 19.3c-1 0-2-0.13-2.9-0.38L5.3 20.7a0.85 0.85 0 0 1-1.2-0.9l0.5-3.1a7.3 7.3 0 0 1-1.85-5.3C2.75 6.95 6.9 3.5 12 3.5z",
  ],
  peak: "M8.1 11.3l2.6 2.6 5.1-5.7",
  motion: "draw",
};
export const versionIcon: IconModel = {
  name: "version",
  body: [
    "M12.95 3.25h4.85a3.2 3.2 0 0 1 3.2 3.2v11.1a3.2 3.2 0 0 1-3.2 3.2h-4.85a3.2 3.2 0 0 1-3.2-3.2v-11.1a3.2 3.2 0 0 1 3.2-3.2z",
  ],
  peak: "M6.1 5.75v12.5M2.75 8.5v7",
  motion: "slide",
};
export const agentIcon: IconModel = {
  name: "agent",
  body: [
    "M8.25 7.25h7.5a4.75 4.75 0 0 1 4.75 4.75v3.75a4.75 4.75 0 0 1-4.75 4.75h-7.5a4.75 4.75 0 0 1-4.75-4.75v-3.75a4.75 4.75 0 0 1 4.75-4.75z",
  ],
  line: "M12 2.75v1.6",
  peak: "M9 12.6v2.4M15 12.6v2.4",
  motion: "blink",
  origin: [12, 13.8],
};
export const agentsIcon: IconModel = {
  name: "agents",
  body: [
    "M6.5 8.75h5.75a3.75 3.75 0 0 1 3.75 3.75v4a3.75 3.75 0 0 1-3.75 3.75h-5.75a3.75 3.75 0 0 1-3.75-3.75v-4a3.75 3.75 0 0 1 3.75-3.75z",
  ],
  line: "M9.4 5v0.75M13.25 3.75h4.25a3.75 3.75 0 0 1 3.75 3.75v6a3.75 3.75 0 0 1-2 3.3",
  peak: "M7.25 13.5v2M11.5 13.5v2",
  motion: "blink",
  origin: [9.4, 14.5],
};
export const generateIcon: IconModel = {
  name: "generate",
  body: [
    "M9.6 5.9a1.2 1.2 0 0 1 2.3 0c0.9 3.7 2.3 5.1 6 6a1.2 1.2 0 0 1 0 2.3c-3.7 0.9-5.1 2.3-6 6a1.2 1.2 0 0 1-2.3 0c-0.9-3.7-2.3-5.1-6-6a1.2 1.2 0 0 1 0-2.3c3.7-0.9 5.1-2.3 6-6z",
  ],
  peak: "M18.6 2.75v4.6M16.3 5.05h4.6",
  motion: "pop",
  origin: [18.6, 5.05],
};
export const autoFixIcon: IconModel = {
  name: "auto-fix",
  line: "M3.75 20.25L13 11",
  spots: [
    "M16.53 3.49A0.5 0.5 0 0 1 17.47 3.49L18.2 5.61A0.3 0.3 0 0 0 18.39 5.8L20.51 6.53A0.5 0.5 0 0 1 20.51 7.47L18.39 8.2A0.3 0.3 0 0 0 18.2 8.39L17.47 10.51A0.5 0.5 0 0 1 16.53 10.51L15.8 8.39A0.3 0.3 0 0 0 15.61 8.2L13.49 7.47A0.5 0.5 0 0 1 13.49 6.53L15.61 5.8A0.3 0.3 0 0 0 15.8 5.61z",
    "M6.03 5.29A0.5 0.5 0 0 1 6.97 5.29L7.11 5.7A0.3 0.3 0 0 0 7.3 5.89L7.71 6.03A0.5 0.5 0 0 1 7.71 6.97L7.3 7.11A0.3 0.3 0 0 0 7.11 7.3L6.97 7.71A0.5 0.5 0 0 1 6.03 7.71L5.89 7.3A0.3 0.3 0 0 0 5.7 7.11L5.29 6.97A0.5 0.5 0 0 1 5.29 6.03L5.7 5.89A0.3 0.3 0 0 0 5.89 5.7z",
  ],
  motion: "pop",
  origin: [17, 7],
};
export const reasoningIcon: IconModel = {
  name: "reasoning",
  body: [
    "M7.75 15.75a4.75 4.75 0 0 1-1.1-9.35 5.75 5.75 0 0 1 10.9-0.2 4.85 4.85 0 0 1-1.05 9.55z",
  ],
  spots: [
    "M7.2 19.65a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0z",
    "M3.9 20.9a1.1 1.1 0 1 0 2.2 0 1.1 1.1 0 1 0-2.2 0z",
  ],
  motion: "rise",
};
export const ideaIcon: IconModel = {
  name: "idea",
  body: [
    "M12 2.75a6.9 6.9 0 0 0-4 12.5c0.75 0.55 1.2 1.2 1.2 1.9h5.6c0-0.7 0.45-1.35 1.2-1.9a6.9 6.9 0 0 0-4-12.5z",
  ],
  peak: "M10 20.9h4",
  motion: "draw",
};
export const planIcon: IconModel = {
  name: "plan",
  body: [
    "M3.35 12.25a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 1 0 -3.8 0z",
    "M3.35 19a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 1 0 -3.8 0z",
  ],
  line: "M11.25 5h9.5M11.25 12.25h9.5M11.25 19h6",
  peak: "M3 5.2l1.7 1.7 3.2-3.8",
  motion: "draw",
};
export const runIcon: IconModel = {
  name: "run",
  body: ["M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0z"],
  spots: [
    "M10 8.9v6.2a0.85 0.85 0 0 0 1.3 0.72l4.9-3.1a0.85 0.85 0 0 0 0-1.44l-4.9-3.1a0.85 0.85 0 0 0-1.3 0.72z",
  ],
  motion: "pop",
  origin: [12.5, 12],
};
export const approvalIcon: IconModel = {
  name: "approval",
  body: [
    "M12 2.9c0.35 0 0.7 0.08 1 0.25l5.6 2.5A2.4 2.4 0 0 1 20 7.85c0.1 6-2.2 10.65-7 13a2.2 2.2 0 0 1-2 0C6.2 18.5 3.9 13.85 4 7.85a2.4 2.4 0 0 1 1.4-2.2l5.6-2.5c0.3-0.17 0.65-0.25 1-0.25z",
  ],
  peak: "M8.4 12.1l2.5 2.5 4.7-5",
  motion: "draw",
};
export const rejectionIcon: IconModel = {
  name: "rejection",
  body: [
    "M12 2.9c0.35 0 0.7 0.08 1 0.25l5.6 2.5A2.4 2.4 0 0 1 20 7.85c0.1 6-2.2 10.65-7 13a2.2 2.2 0 0 1-2 0C6.2 18.5 3.9 13.85 4 7.85a2.4 2.4 0 0 1 1.4-2.2l5.6-2.5c0.3-0.17 0.65-0.25 1-0.25z",
  ],
  peak: "M9.4 9.1l5.2 5.2M14.6 9.1l-5.2 5.2",
  motion: "draw",
};
export const checkpointIcon: IconModel = {
  name: "checkpoint",
  line: "M6 2.75v3M6 18.25v3M20.75 17.5v-2A3.5 3.5 0 0 0 17.25 12H12.5M15.7 8.8L12.4 12l3.3 3.2",
  spots: ["M2.9 12a3.1 3.1 0 1 0 6.2 0 3.1 3.1 0 1 0-6.2 0z"],
  motion: "pop",
  origin: [6, 12],
};
export const handoffIcon: IconModel = {
  name: "handoff",
  body: [
    "M2.5 16.25a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0z",
    "M16.55 12.75h2.4a2.3 2.3 0 0 1 2.3 2.3v2.4a2.3 2.3 0 0 1-2.3 2.3h-2.4a2.3 2.3 0 0 1-2.3-2.3v-2.4a2.3 2.3 0 0 1 2.3-2.3z",
  ],
  peak: "M5.75 8.9a6.4 6.4 0 0 1 11.6-1.6M18 3.4v4.35h-4.35",
  motion: "slide",
};
export const memoryIcon: IconModel = {
  name: "memory",
  body: [
    "M5.35 5.75h13.3a2.6 2.6 0 0 1 2.6 2.6v4.8a2.6 2.6 0 0 1-2.6 2.6h-13.3a2.6 2.6 0 0 1-2.6-2.6v-4.8a2.6 2.6 0 0 1 2.6-2.6z",
  ],
  line: "M7 18.75v1.5M12 18.75v1.5M17 18.75v1.5",
  spots: [
    "M7.5 9h2.2a1.1 1.1 0 0 1 1.1 1.1v1.3a1.1 1.1 0 0 1-1.1 1.1h-2.2a1.1 1.1 0 0 1-1.1-1.1v-1.3a1.1 1.1 0 0 1 1.1-1.1z",
  ],
  motion: "slide",
};
export const toolIcon: IconModel = {
  name: "tool",
  spots: [
    "M14.4 3.35a5.7 5.7 0 0 1 2.2-0.2c0.75 0.05 1 0.9 0.5 1.4L15 6.7V9h2.3l2.15-2.1c0.5-0.5 1.35-0.25 1.4 0.5a5.7 5.7 0 0 1-7.5 5.9l-5.9 6.6a2.6 2.6 0 0 1-3.7-3.7l6.6-5.9a5.7 5.7 0 0 1 4.05-6.95z",
  ],
  motion: "sweep",
  origin: [12, 12],
  moves: "all",
};
export const replayIcon: IconModel = {
  name: "replay",
  line: "M5 7.4A8.4 8.4 0 1 1 3.7 11.6M4.2 3.4v4.4h3.9",
  spots: [
    "M10.9 9.6v5a0.75 0.75 0 0 0 1.15 0.63l3.9-2.5a0.75 0.75 0 0 0 0-1.26l-3.9-2.5a0.75 0.75 0 0 0-1.15 0.63z",
  ],
  motion: "pop",
  origin: [13, 12.1],
};
export const workflowIcon: IconModel = {
  name: "workflow",
  body: [
    "M4.85 9.1h1.55a2.1 2.1 0 0 1 2.1 2.1v1.6a2.1 2.1 0 0 1 -2.1 2.1h-1.55a2.1 2.1 0 0 1 -2.1 -2.1v-1.6a2.1 2.1 0 0 1 2.1 -2.1z",
  ],
  line: "M8.5 12h3M12.4 6.1a0.9 0.9 0 0 0-0.9 0.9v10a0.9 0.9 0 0 0 0.9 0.9",
  spots: [
    "M17.6 3.25h1.7a2 2 0 0 1 2 2v1.7a2 2 0 0 1 -2 2h-1.7a2 2 0 0 1 -2 -2v-1.7a2 2 0 0 1 2 -2z",
    "M17.6 15.05h1.7a2 2 0 0 1 2 2v1.7a2 2 0 0 1 -2 2h-1.7a2 2 0 0 1 -2 -2v-1.7a2 2 0 0 1 2 -2z",
  ],
  motion: "pop",
  origin: [18.4, 12],
};
export const triggerIcon: IconModel = {
  name: "trigger",
  body: [
    "M7.75 3.25h8.5a4.5 4.5 0 0 1 4.5 4.5v8.5a4.5 4.5 0 0 1-4.5 4.5h-8.5a4.5 4.5 0 0 1-4.5-4.5v-8.5a4.5 4.5 0 0 1 4.5-4.5z",
  ],
  spots: [
    "M12.78 8.72A0.72 0.72 0 0 0 11.5 8.25L8.72 11.92A0.72 0.72 0 0 0 9.3 13.06L11.05 13.06A0.27 0.27 0 0 1 11.31 13.35L11.22 15.28A0.72 0.72 0 0 0 12.5 15.75L15.28 12.08A0.72 0.72 0 0 0 14.7 10.94L12.95 10.94A0.27 0.27 0 0 1 12.69 10.65z",
  ],
  motion: "pop",
  origin: [12, 12],
};
export const promptIcon: IconModel = {
  name: "prompt",
  body: ["M6.75 5.5h10.5a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-5a4 4 0 0 1 4-4z"],
  detail: "M11 12h6",
  peak: "M7.25 9.75v4.5",
  motion: "draw",
};
export const modelIcon: IconModel = {
  name: "model",
  body: [
    "M3 5.75a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0z",
    "M3 18.25a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0z",
  ],
  line: "M7.6 7.1l8.4 4.9-8.4 4.9M5.5 8.25v7.5",
  spots: ["M15 12a2.9 2.9 0 1 0 5.8 0 2.9 2.9 0 1 0-5.8 0z"],
  motion: "pop",
  origin: [17.9, 12],
};
export const contextIcon: IconModel = {
  name: "context",
  line: "M7.5 3.5h-1A3 3 0 0 0 3.5 6.5v11a3 3 0 0 0 3 3h1M16.5 3.5h1a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3h-1",
  peak: "M8.5 9.5h7M8.5 14.5h4.25",
  motion: "draw",
};
export const knowledgeIcon: IconModel = {
  name: "knowledge",
  body: ["M7.25 2.9h10.5a2 2 0 0 1 2 2v14.2a2 2 0 0 1-2 2H7.25a3 3 0 0 1-3-3V5.9a3 3 0 0 1 3-3z"],
  detail: "M8 17.4h8",
  spots: [
    "M11.53 6.49A0.5 0.5 0 0 1 12.47 6.49L13.1 8.32A0.3 0.3 0 0 0 13.28 8.5L15.11 9.13A0.5 0.5 0 0 1 15.11 10.07L13.28 10.7A0.3 0.3 0 0 0 13.1 10.88L12.47 12.71A0.5 0.5 0 0 1 11.53 12.71L10.9 10.88A0.3 0.3 0 0 0 10.72 10.7L8.89 10.07A0.5 0.5 0 0 1 8.89 9.13L10.72 8.5A0.3 0.3 0 0 0 10.9 8.32z",
  ],
  motion: "pop",
  origin: [12, 9.6],
};
export const sourceIcon: IconModel = {
  name: "source",
  line: "M3.25 7.25h8.75M3.25 13h17.5M3.25 18.75h11.5",
  spots: ["M15.3 6.75a2.7 2.7 0 1 0 5.4 0 2.7 2.7 0 1 0 -5.4 0z"],
  motion: "pop",
  origin: [18, 6.75],
};
export const citationIcon: IconModel = {
  name: "citation",
  line: "M8 3.75H6A2.25 2.25 0 0 0 3.75 6v12A2.25 2.25 0 0 0 6 20.25h2M16 3.75h2A2.25 2.25 0 0 1 20.25 6v12A2.25 2.25 0 0 1 18 20.25h-2",
  peak: "M9.75 9.75L12.5 8v8.25",
  motion: "draw",
};
export const evaluateIcon: IconModel = {
  name: "evaluate",
  line: "M13 6.75h7.5M13 17.25h7.5M4 14.9l4.6 4.6M8.6 14.9L4 19.5",
  peak: "M3.5 7.1l2 2 4-4.6",
  motion: "draw",
};
export const guardrailIcon: IconModel = {
  name: "guardrail",
  body: [
    "M5.35 5.25h13.3a2.6 2.6 0 0 1 2.6 2.6v3.3a2.6 2.6 0 0 1 -2.6 2.6h-13.3a2.6 2.6 0 0 1 -2.6 -2.6v-3.3a2.6 2.6 0 0 1 2.6 -2.6z",
  ],
  line: "M6.75 13.75v5.75M17.25 13.75v5.75",
  peak: "M7.6 13.75l3.1-8.5M13.3 13.75l3.1-8.5",
  peakWidth: 1.8,
  motion: "draw",
};
export const budgetIcon: IconModel = {
  name: "budget",
  line: "M14.7 9.7c-0.3-1.1-1.35-1.7-2.7-1.7-1.6 0-2.75 0.8-2.75 2 0 3 5.5 1.3 5.5 4.2 0 1.2-1.15 2-2.75 2-1.35 0-2.4-0.6-2.7-1.7M12 6.3V8M12 16.2v1.7M2.84 13.29A9.25 9.25 0 0 1 3.02 9.76M3.99 7.37A9.25 9.25 0 0 1 6.31 4.71",
  peak: "M12 2.75A9.25 9.25 0 1 1 4.71 17.69",
  motion: "draw",
};
export const artifactIcon: IconModel = {
  name: "artifact",
  body: ["M6.75 3.5h10.5a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-9a4 4 0 0 1 4-4z"],
  detail: "M6.25 7.25h2.5",
  spots: [
    "M12.93 9.39A0.5 0.5 0 0 1 13.87 9.39L14.6 11.51A0.3 0.3 0 0 0 14.79 11.7L16.91 12.43A0.5 0.5 0 0 1 16.91 13.37L14.79 14.1A0.3 0.3 0 0 0 14.6 14.29L13.87 16.41A0.5 0.5 0 0 1 12.93 16.41L12.2 14.29A0.3 0.3 0 0 0 12.01 14.1L9.89 13.37A0.5 0.5 0 0 1 9.89 12.43L12.01 11.7A0.3 0.3 0 0 0 12.2 11.51z",
  ],
  motion: "pop",
  origin: [13.4, 12.9],
};
export const skillIcon: IconModel = {
  name: "skill",
  body: [
    "M3.25 9A2 2 0 0 1 5.25 7h2.9a2.65 2.65 0 1 1 4.7 0h2.9a2 2 0 0 1 2 2v2.4a2.65 2.65 0 1 1 0 4.7v2.65a2 2 0 0 1-2 2H5.25a2 2 0 0 1-2-2z",
  ],
  peak: "M7.75 14l2 2 3.75-4.2",
  motion: "draw",
};
export const queueIcon: IconModel = {
  name: "queue",
  line: "M4.1 13.75h15.8M4.1 19h15.8",
  spots: [
    "M5.65 3.75h12.7a2.4 2.4 0 0 1 2.4 2.4v0.7a2.4 2.4 0 0 1-2.4 2.4h-12.7a2.4 2.4 0 0 1-2.4-2.4v-0.7a2.4 2.4 0 0 1 2.4-2.4z",
  ],
  motion: "rise",
};
export const takeoverIcon: IconModel = {
  name: "takeover",
  body: [
    "M2.75 19.4a5.7 5.4 0 0 1 11.4 0 0.85 0.85 0 0 1-0.85 0.85H3.6a0.85 0.85 0 0 1-0.85-0.85z",
    "M4.9 7.4a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0z",
  ],
  peak: "M21.25 10h-5.5M18.75 7l-3 3 3 3",
  motion: "slide",
};
export const instantIcon: IconModel = {
  name: "instant",
  spots: [
    "M13.34 6.21A1.15 1.15 0 0 0 11.28 5.46L6.36 11.97A1.15 1.15 0 0 0 7.27 13.8L10.46 13.8A0.39 0.39 0 0 1 10.84 14.21L10.66 17.79A1.15 1.15 0 0 0 12.72 18.54L17.64 12.03A1.15 1.15 0 0 0 16.73 10.2L13.54 10.2A0.39 0.39 0 0 1 13.16 9.79z",
  ],
  motion: "pop",
  origin: [12, 12],
};
export const messageIcon: IconModel = {
  name: "message",
  body: [
    "M12 3.5c5.1 0 9.25 3.45 9.25 7.9S17.1 19.3 12 19.3c-1 0-2-0.13-2.9-0.38L5.3 20.7a0.85 0.85 0 0 1-1.2-0.9l0.5-3.1a7.3 7.3 0 0 1-1.85-5.3C2.75 6.95 6.9 3.5 12 3.5z",
  ],
  spots: [
    "M6.65 11.4a1.35 1.35 0 1 0 2.7 0 1.35 1.35 0 1 0-2.7 0zM10.65 11.4a1.35 1.35 0 1 0 2.7 0 1.35 1.35 0 1 0-2.7 0zM14.65 11.4a1.35 1.35 0 1 0 2.7 0 1.35 1.35 0 1 0-2.7 0z",
  ],
  motion: "rise",
};
export const conversationIcon: IconModel = {
  name: "conversation",
  body: [
    "M6.25 3.25h6.5A3.5 3.5 0 0 1 16.25 6.75v2.5a3.5 3.5 0 0 1-3.5 3.5H8.1l-2.7 2.2a0.75 0.75 0 0 1-1.2-0.6V12.3a3.5 3.5 0 0 1-1.45-2.85v-2.7a3.5 3.5 0 0 1 3.5-3.5z",
  ],
  spots: [
    "M13.25 12.25h4.75a3.25 3.25 0 0 1 3.25 3.25v1.1a3.25 3.25 0 0 1-1.4 2.7v1.3a0.7 0.7 0 0 1-1.15 0.55l-1.6-1.3h-3.85a3.25 3.25 0 0 1-3.25-3.25v-1.1a3.25 3.25 0 0 1 3.25-3.25z",
  ],
  motion: "pop",
  origin: [15.5, 16],
};
export const commentIcon: IconModel = {
  name: "comment",
  body: [
    "M7 3.5h10a4.25 4.25 0 0 1 4.25 4.25v5.5A4.25 4.25 0 0 1 17 17.5h-4.3l-4.1 3.2a0.9 0.9 0 0 1-1.45-0.7v-2.5H7a4.25 4.25 0 0 1-4.25-4.25v-5.5A4.25 4.25 0 0 1 7 3.5z",
  ],
  peak: "M7.5 8.5h9M7.5 12.5h4.5",
  motion: "draw",
};
export const mentionIcon: IconModel = {
  name: "mention",
  line: "M15.75 12v1.25a2.75 2.75 0 0 0 5.5 0V12a9.25 9.25 0 1 0-3.7 7.4",
  spots: ["M8.25 12a3.75 3.75 0 1 0 7.5 0 3.75 3.75 0 1 0-7.5 0z"],
  motion: "pop",
  origin: [12, 12],
};
export const channelIcon: IconModel = {
  name: "channel",
  line: "M9.75 4L7.25 20M16.75 4l-2.5 16",
  peak: "M4.5 9h15.75M3.75 15h15.75",
  motion: "draw",
};
export const sendIcon: IconModel = {
  name: "send",
  body: [
    "M20.9 4.35L15.2 19.9a1.35 1.35 0 0 1-2.5 0.1L9.75 14.25 4 11.3a1.35 1.35 0 0 1 0.1-2.5L19.65 3.1a0.98 0.98 0 0 1 1.25 1.25z",
  ],
  peak: "M10.6 13.4l4-4",
  motion: "fly",
  moves: "all",
};
export const replyIcon: IconModel = {
  name: "reply",
  line: "M9 4.75l-5.5 5.5 5.5 5.5M3.75 10.25h9.75a7 7 0 0 1 7 7v1.5",
  motion: "slide",
  moves: "all",
};
export const forwardIcon: IconModel = {
  name: "forward",
  line: "M15 4.75l5.5 5.5-5.5 5.5M20.25 10.25H10.5a7 7 0 0 0-7 7v1.5",
  motion: "slide",
  moves: "all",
};
export const mailIcon: IconModel = {
  name: "mail",
  body: [
    "M6.5 4.75h11a3.75 3.75 0 0 1 3.75 3.75v7a3.75 3.75 0 0 1-3.75 3.75h-11a3.75 3.75 0 0 1-3.75-3.75v-7a3.75 3.75 0 0 1 3.75-3.75z",
  ],
  peak: "M7 9.6l3.35 2.6a2.7 2.7 0 0 0 3.3 0L17 9.6",
  motion: "dip",
};
export const mailOpenIcon: IconModel = {
  name: "mail-open",
  body: [
    "M2.75 9.9a3 3 0 0 1 1.4-2.55l6.2-3.9a3.1 3.1 0 0 1 3.3 0l6.2 3.9a3 3 0 0 1 1.4 2.55v7.35a3.5 3.5 0 0 1-3.5 3.5H6.25a3.5 3.5 0 0 1-3.5-3.5z",
  ],
  peak: "M7 12.3l3.4 2.4a2.8 2.8 0 0 0 3.2 0l3.4-2.4",
  motion: "rise",
};
export const inboxIcon: IconModel = {
  name: "inbox",
  body: [
    "M7.25 3.5h9.5a4.25 4.25 0 0 1 4.25 4.25v8.5a4.25 4.25 0 0 1-4.25 4.25h-9.5a4.25 4.25 0 0 1-4.25-4.25v-8.5a4.25 4.25 0 0 1 4.25-4.25z",
  ],
  peak: "M6.5 13.25h2.1l1.4 2.4h4l1.4-2.4h2.1",
  motion: "draw",
};
export const personIcon: IconModel = {
  name: "person",
  body: ["M4.25 20a7.75 6.25 0 0 1 15.5 0 0.9 0.9 0 0 1-0.9 0.9H5.15a0.9 0.9 0 0 1-0.9-0.9z"],
  spots: ["M8.15 6.75a3.85 3.85 0 1 0 7.7 0 3.85 3.85 0 1 0-7.7 0z"],
  motion: "nod",
};
export const peopleIcon: IconModel = {
  name: "people",
  body: [
    "M2.75 19.6a6 5.4 0 0 1 12 0 0.85 0.85 0 0 1-0.85 0.85H3.6a0.85 0.85 0 0 1-0.85-0.85z",
    "M5.35 7.75a3.4 3.4 0 1 0 6.8 0 3.4 3.4 0 1 0-6.8 0z",
  ],
  peak: "M16.1 4.6a3.4 3.4 0 0 1 0 6.3M18 14.9a6 6 0 0 1 3 4.6",
  motion: "rise",
};
export const personAddIcon: IconModel = {
  name: "person-add",
  body: [
    "M2.75 19.4a6 5.4 0 0 1 12 0 0.85 0.85 0 0 1-0.85 0.85H3.6a0.85 0.85 0 0 1-0.85-0.85z",
    "M5.25 7.4a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0z",
  ],
  peak: "M18.25 7.25v6M15.25 10.25h6",
  motion: "pop",
  origin: [18.25, 10.25],
};
export const personCheckIcon: IconModel = {
  name: "person-check",
  body: [
    "M2.75 19.4a6 5.4 0 0 1 12 0 0.85 0.85 0 0 1-0.85 0.85H3.6a0.85 0.85 0 0 1-0.85-0.85z",
    "M5.25 7.4a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0z",
  ],
  peak: "M15.4 10.5l2 2 3.85-4.3",
  motion: "draw",
};
export const personRemoveIcon: IconModel = {
  name: "person-remove",
  body: [
    "M2.75 19.4a6 5.4 0 0 1 12 0 0.85 0.85 0 0 1-0.85 0.85H3.6a0.85 0.85 0 0 1-0.85-0.85z",
    "M5.25 7.4a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0z",
  ],
  peak: "M16 8.1l4.4 4.4M20.4 8.1L16 12.5",
  motion: "pop",
  origin: [18.25, 10.25],
};
export const accountIcon: IconModel = {
  name: "account",
  body: ["M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z"],
  spots: [
    "M9.6 9.2a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 1 0 -4.8 0z",
    "M7.9 16.75a4.1 3.3 0 0 1 8.2 0 0.75 0.75 0 0 1-0.75 0.75h-6.7a0.75 0.75 0 0 1-0.75-0.75z",
  ],
  motion: "nod",
};
export const identityIcon: IconModel = {
  name: "identity",
  body: ["M6.75 4.5h10.5a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-7a4 4 0 0 1 4-4z"],
  detail: "M14.25 10h3.5M14.25 14h3.5",
  spots: [
    "M7 9.2a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0 -3.4 0z",
    "M5.7 15a3 2 0 0 1 6 0 0.7 0.7 0 0 1-0.7 0.7h-4.600a0.7 0.7 0 0 1-0.7-0.7z",
  ],
  motion: "nod",
};
export const teamIcon: IconModel = {
  name: "team",
  body: ["M6.4 19.6a5.6 5 0 0 1 11.2 0 0.85 0.85 0 0 1-0.85 0.85h-9.5a0.85 0.85 0 0 1-0.85-0.85z"],
  line: "M5.4 5.6a2.5 2.5 0 0 0 0 4.9M18.6 5.6a2.5 2.5 0 0 1 0 4.9M4.6 14.2a5 5 0 0 0-2.1 3.2M19.4 14.2a5 5 0 0 1 2.1 3.2",
  spots: ["M8.6 7.6a3.4 3.4 0 1 0 6.8 0 3.4 3.4 0 1 0-6.8 0z"],
  motion: "nod",
};
export const roleIcon: IconModel = {
  name: "role",
  body: [
    "M2.75 19.4a6 5.4 0 0 1 12 0 0.85 0.85 0 0 1-0.85 0.85H3.6a0.85 0.85 0 0 1-0.85-0.85z",
    "M5.25 7.4a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0z",
  ],
  spots: [
    "M17.75 6.1a1 1 0 0 1 0.7 0l2.4 0.85a0.8 0.8 0 0 1 0.55 0.75v2.6c0 2-1.35 3.4-3 4.1a0.8 0.8 0 0 1-0.6 0c-1.65-0.7-3-2.1-3-4.1V7.7a0.8 0.8 0 0 1 0.55-0.75z",
  ],
  motion: "pop",
  origin: [18.1, 10.2],
};
export const reactionIcon: IconModel = {
  name: "reaction",
  body: ["M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0z"],
  detail: "M9 9.4v0.6M15 9.4v0.6",
  peak: "M8 14a4.7 4.7 0 0 0 8 0",
  motion: "draw",
};
export const likeIcon: IconModel = {
  name: "like",
  body: [
    "M8.25 10.4l3-6.4a1.55 1.55 0 0 1 2.95 0.65V8.9h4.25a2.5 2.5 0 0 1 2.45 3l-1.2 6a2.9 2.9 0 0 1-2.85 2.35h-7.6a1 1 0 0 1-1-1z",
  ],
  peak: "M4 11v9",
  motion: "sweep",
  origin: [4, 20],
  moves: "all",
};
export const dislikeIcon: IconModel = {
  name: "dislike",
  body: [
    "M8.25 13.6l3 6.4a1.55 1.55 0 0 0 2.95-0.65V15.1h4.25a2.5 2.5 0 0 0 2.45-3l-1.2-6a2.9 2.9 0 0 0-2.85-2.35h-7.6a1 1 0 0 0-1 1z",
  ],
  peak: "M4 13V4",
  motion: "tilt",
  origin: [4, 4],
  moves: "all",
};
export const callIcon: IconModel = {
  name: "call",
  body: [
    "M5.3 3.25h2.5a1.65 1.65 0 0 1 1.55 1.15l0.9 2.8a1.65 1.65 0 0 1-0.5 1.75L8.3 10.2a12 12 0 0 0 5.5 5.5l1.25-1.45a1.65 1.65 0 0 1 1.75-0.5l2.8 0.9a1.65 1.65 0 0 1 1.15 1.55v2.5a2 2 0 0 1-2.15 2.05A17 17 0 0 1 3.25 5.4 2 2 0 0 1 5.3 3.25z",
  ],
  peak: "M14.5 3.5a6.3 6.3 0 0 1 6 6",
  motion: "swing",
  origin: [8.5, 15.5],
  moves: "all",
};
export const announcementIcon: IconModel = {
  name: "announcement",
  body: [
    "M2.75 9.93A1.9 1.9 0 0 1 4 8.15L13.95 4.53A1.9 1.9 0 0 1 16.5 6.31L16.5 16.19A1.9 1.9 0 0 1 13.95 17.97L4 14.35A1.9 1.9 0 0 1 2.75 12.57z",
  ],
  line: "M6.6 15.2l0.7 3.6a2 2 0 0 0 3.95-0.35v-1.4",
  peak: "M20.4 9v4.5",
  motion: "draw",
};
export const translateIcon: IconModel = {
  name: "translate",
  line: "M3 5.6h10.25M8.1 3.25v2.35M11.4 5.6c-0.7 3.9-3.6 7.1-7.9 8.65M5.2 8.9c1 2.2 2.3 3.7 4.4 4.8",
  peak: "M12.25 20.5l4.4-9.75 4.4 9.75M13.7 17.5h5.9",
  motion: "rise",
};
export const languageIcon: IconModel = {
  name: "language",
  body: [
    "M7 3.5h10a4.25 4.25 0 0 1 4.25 4.25v5.5A4.25 4.25 0 0 1 17 17.5h-4.3l-4.1 3.2a0.9 0.9 0 0 1-1.45-0.7v-2.5H7a4.25 4.25 0 0 1-4.25-4.25v-5.5A4.25 4.25 0 0 1 7 3.5z",
  ],
  peak: "M9 13.4l3-6.65 3 6.65M10.1 11.25h3.8",
  motion: "draw",
};
export const emojiAddIcon: IconModel = {
  name: "emoji-add",
  body: ["M2.75 13.25a8 8 0 1 0 16 0 8 8 0 1 0-16 0z"],
  detail: "M8.25 11.4v0.4M13.25 11.4v0.4M7.6 15.6a4 4 0 0 0 6.3 0",
  peak: "M18.75 2.75v5.5M16 5.5h5.5",
  motion: "pop",
  origin: [18.75, 5.5],
};
export const muteIcon: IconModel = {
  name: "mute",
  body: [
    "M7 3.5h10a4.25 4.25 0 0 1 4.25 4.25v5.5A4.25 4.25 0 0 1 17 17.5h-4.3l-4.1 3.2a0.9 0.9 0 0 1-1.45-0.7v-2.5H7a4.25 4.25 0 0 1-4.25-4.25v-5.5A4.25 4.25 0 0 1 7 3.5z",
  ],
  peak: "M3.5 3.5l17 17",
  motion: "draw",
};
export const threadIcon: IconModel = {
  name: "thread",
  body: [
    "M6.25 3.25h11.5a3 3 0 0 1 3 3v0.75a3 3 0 0 1-3 3h-11.5a3 3 0 0 1-3-3v-0.75a3 3 0 0 1 3-3z",
  ],
  line: "M6.25 10v3.75a3.5 3.5 0 0 0 3.5 3.5h0.25",
  spots: [
    "M15.85 13.9h2.3a2.6 2.6 0 0 1 2.6 2.6v1.55a2.6 2.6 0 0 1-2.6 2.6h-2.3a2.6 2.6 0 0 1-2.6-2.6v-1.55a2.6 2.6 0 0 1 2.6-2.6z",
  ],
  motion: "slide",
};
export const tableIcon: IconModel = {
  name: "table",
  body: [
    "M6.5 3.75h11a3.75 3.75 0 0 1 3.75 3.75v9a3.75 3.75 0 0 1-3.75 3.75h-11a3.75 3.75 0 0 1-3.75-3.75v-9a3.75 3.75 0 0 1 3.75-3.75z",
  ],
  detail: "M2.75 9h18.5M8.75 9v11.25",
  spots: [
    "M13.5 12.1h3a1.5 1.5 0 0 1 1.5 1.5v1.9a1.5 1.5 0 0 1-1.5 1.5h-3a1.5 1.5 0 0 1-1.5-1.5v-1.9a1.5 1.5 0 0 1 1.5-1.5z",
  ],
  motion: "pop",
  origin: [15, 14.6],
};
export const rowAddIcon: IconModel = {
  name: "row-add",
  body: [
    "M5.75 3.5h12.5a3 3 0 0 1 3 3v2.25a3 3 0 0 1-3 3h-12.5a3 3 0 0 1-3-3v-2.25a3 3 0 0 1 3-3z",
  ],
  detail: "M12 3.5v8.25",
  peak: "M12 15v6M9 18h6",
  motion: "pop",
  origin: [12, 18],
};
export const columnAddIcon: IconModel = {
  name: "column-add",
  body: [
    "M6.5 2.75h2.25a3 3 0 0 1 3 3v12.5a3 3 0 0 1-3 3h-2.25a3 3 0 0 1-3-3v-12.5a3 3 0 0 1 3-3z",
  ],
  detail: "M3.5 12h8.25",
  peak: "M18 9v6M15 12h6",
  motion: "pop",
  origin: [18, 12],
};
export const pivotIcon: IconModel = {
  name: "pivot",
  body: [
    "M4.55 2.75h1.9a1.8 1.8 0 0 1 1.8 1.8v1.9a1.8 1.8 0 0 1-1.8 1.8h-1.9a1.8 1.8 0 0 1-1.8-1.8v-1.9a1.8 1.8 0 0 1 1.8-1.8z",
  ],
  line: "M12.25 5.5h8.25M5.5 12.25v8.25",
  peak: "M12 18.75h3.75a3 3 0 0 0 3-3V12M15.9 14.6l2.85-2.85 2.85 2.85",
  motion: "draw",
};
export const formulaIcon: IconModel = {
  name: "formula",
  line: "M16.5 4.5c-2.9-1.3-4.9-0.2-5.4 2.9L9.3 17c-0.5 2.9-2.2 3.9-4.8 2.9M6.5 10h8",
  peak: "M15 13.75l5.25 6M20.25 13.75l-5.25 6",
  motion: "pop",
  origin: [17.6, 16.75],
};
export const groupIcon: IconModel = {
  name: "group",
  body: [
    "M8 6.5h1.6a1.5 1.5 0 0 1 1.5 1.5v1.6a1.5 1.5 0 0 1-1.5 1.5h-1.6a1.5 1.5 0 0 1-1.5-1.5v-1.6a1.5 1.5 0 0 1 1.5-1.5z",
  ],
  line: "M3.25 7V5.75a2.5 2.5 0 0 1 2.5-2.5H7M17 3.25h1.25a2.5 2.5 0 0 1 2.5 2.5V7M20.75 17v1.25a2.5 2.5 0 0 1-2.5 2.5H17M7 20.75H5.75a2.5 2.5 0 0 1-2.5-2.5V17",
  spots: [
    "M14.4 12.9h1.6a1.5 1.5 0 0 1 1.5 1.5v1.6a1.5 1.5 0 0 1-1.5 1.5h-1.6a1.5 1.5 0 0 1-1.5-1.5v-1.6a1.5 1.5 0 0 1 1.5-1.5z",
  ],
  motion: "pop",
  origin: [15.25, 15.25],
};
export const chartIcon: IconModel = {
  name: "chart",
  body: [
    "M4.5 12.25h0.5a1.5 1.5 0 0 1 1.5 1.5v5.5a1.5 1.5 0 0 1-1.5 1.5h-0.5a1.5 1.5 0 0 1-1.5-1.5v-5.5a1.5 1.5 0 0 1 1.5-1.5z",
    "M11 8h0.5a1.5 1.5 0 0 1 1.5 1.5v9.75a1.5 1.5 0 0 1-1.5 1.5h-0.5a1.5 1.5 0 0 1-1.5-1.5v-9.75a1.5 1.5 0 0 1 1.5-1.5z",
  ],
  spots: [
    "M17.9 3.25h0.8a1.9 1.9 0 0 1 1.9 1.9v13.7a1.9 1.9 0 0 1-1.9 1.9h-0.8a1.9 1.9 0 0 1-1.9-1.9v-13.7a1.9 1.9 0 0 1 1.9-1.9z",
  ],
  motion: "grow",
  origin: [18.6, 20.75],
};
export const chartLineIcon: IconModel = {
  name: "chart-line",
  line: "M3.5 3.5v13.25a3.75 3.75 0 0 0 3.75 3.75H20.5",
  peak: "M7.5 14.5l3.6-4.2 3.2 2.6 5.4-6.8",
  motion: "draw",
};
export const chartAreaIcon: IconModel = {
  name: "chart-area",
  line: "M3.5 3.5v13.25a3.75 3.75 0 0 0 3.75 3.75H20.5",
  spots: [
    "M7.6 12.95a1.4 1.4 0 0 1 0.45-1l2.6-2.6a1.4 1.4 0 0 1 1.9-0.05l1.5 1.3a1.4 1.4 0 0 0 1.9-0.05l2-2a1.3 1.3 0 0 1 2.2 0.95v5.45a1.5 1.5 0 0 1-1.5 1.5h-9.55a1.5 1.5 0 0 1-1.5-1.5z",
  ],
  motion: "rise",
};
export const chartPieIcon: IconModel = {
  name: "chart-pie",
  body: [
    "M10 5.2a1.3 1.3 0 0 0-1.6-1.25 8.75 8.75 0 1 0 11.65 11.65A1.3 1.3 0 0 0 18.8 14h-6.3a2.5 2.5 0 0 1-2.5-2.5z",
  ],
  spots: [
    "M13.5 4.1a1.25 1.25 0 0 1 1.6-1.2 8.7 8.7 0 0 1 6 6 1.25 1.25 0 0 1-1.2 1.6h-4.4a2 2 0 0 1-2-2z",
  ],
  motion: "fly",
};
export const chartScatterIcon: IconModel = {
  name: "chart-scatter",
  line: "M3.5 3.5v13.25a3.75 3.75 0 0 0 3.75 3.75H20.5",
  spots: [
    "M6.8 14a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0z",
    "M11 8.6a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0z",
    "M16 12.8a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0z",
    "M17 5.4a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0z",
  ],
  motion: "rise",
};
export const funnelIcon: IconModel = {
  name: "funnel",
  body: [
    "M3.77 6.12A1.6 1.6 0 0 1 5 3.5L19 3.5A1.6 1.6 0 0 1 20.23 6.12L15.12 12.31A1.6 1.6 0 0 0 14.75 13.33L14.75 18.6A1.6 1.6 0 0 1 13.15 20.2L10.85 20.2A1.6 1.6 0 0 1 9.25 18.6L9.25 13.33A1.6 1.6 0 0 0 8.88 12.31z",
  ],
  peak: "M9.6 7h4.8",
  motion: "dip",
};
export const heatmapIcon: IconModel = {
  name: "heatmap",
  line: "M5.4 5.4h0.01M5.4 18.6h0.01M12 18.6h0.01",
  spots: [
    "M17.27 3.1h2.25a1.38 1.38 0 0 1 1.38 1.38v2.25a1.38 1.38 0 0 1 -1.38 1.38h-2.25a1.38 1.38 0 0 1 -1.38 -1.38v-2.25a1.38 1.38 0 0 1 1.38 -1.38z",
    "M10.96 9.7h2.07a1.26 1.26 0 0 1 1.26 1.26v2.07a1.26 1.26 0 0 1 -1.26 1.26h-2.07a1.26 1.26 0 0 1 -1.26 -1.26v-2.07a1.26 1.26 0 0 1 1.26 -1.26z",
    "M17.36 9.7h2.07a1.26 1.26 0 0 1 1.26 1.26v2.07a1.26 1.26 0 0 1 -1.26 1.26h-2.07a1.26 1.26 0 0 1 -1.26 -1.26v-2.07a1.26 1.26 0 0 1 1.26 -1.26z",
    "M11.24 3.9h1.53a0.94 0.94 0 0 1 0.94 0.94v1.53a0.94 0.94 0 0 1 -0.94 0.94h-1.53a0.94 0.94 0 0 1 -0.94 -0.94v-1.53a0.94 0.94 0 0 1 0.94 -0.94z",
    "M4.73 10.5h1.35a0.83 0.83 0 0 1 0.83 0.83v1.35a0.83 0.83 0 0 1 -0.83 0.83h-1.35a0.83 0.83 0 0 1 -0.83 -0.83v-1.35a0.83 0.83 0 0 1 0.83 -0.83z",
    "M17.72 16.9h1.35a0.83 0.83 0 0 1 0.83 0.83v1.35a0.83 0.83 0 0 1 -0.83 0.83h-1.35a0.83 0.83 0 0 1 -0.83 -0.83v-1.35a0.83 0.83 0 0 1 0.83 -0.83z",
  ],
  motion: "pop",
  origin: [15.3, 8.7],
};
export const trendingUpIcon: IconModel = {
  name: "trending-up",
  line: "M3 17.25l5.6-5.9 3.9 3.6",
  peak: "M14.6 12.4l6.2-6.4M15.25 5.75H21v5.75",
  motion: "fly",
};
export const trendingDownIcon: IconModel = {
  name: "trending-down",
  line: "M3 6.75l5.6 5.9 3.9-3.6",
  peak: "M14.6 11.6l6.2 6.4M15.25 18.25H21V12.5",
  motion: "dip",
};
export const dashboardIcon: IconModel = {
  name: "dashboard",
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
};
export const metricIcon: IconModel = {
  name: "metric",
  line: "M4.6 18.6a9.25 9.25 0 1 1 14.8 0",
  spots: ["M10.3 13.4a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0z"],
  peak: "M12 13.5l3.9-3.9",
  motion: "sweep",
  origin: [12, 13.4],
};
export const targetIcon: IconModel = {
  name: "target",
  body: ["M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z"],
  detail: "M12 6.6a5.4 5.4 0 1 0 5.4 5.4",
  spots: ["M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0z"],
  motion: "pop",
  origin: [12, 12],
};
export const databaseIcon: IconModel = {
  name: "database",
  body: [
    "M12 2.9c4.6 0 8 1.4 8 3.3v11.6c0 1.9-3.4 3.3-8 3.3s-8-1.4-8-3.3V6.2c0-1.9 3.4-3.3 8-3.3z",
  ],
  detail: "M4 6.4c0 1.9 3.4 3.3 8 3.3s8-1.4 8-3.3",
  peak: "M8.25 15.4c1.1 0.25 2.35 0.35 3.75 0.35s2.65-0.1 3.75-0.35",
  motion: "draw",
};
export const percentIcon: IconModel = {
  name: "percent",
  line: "M18.75 5.25L5.25 18.75",
  spots: [
    "M4.15 6.75a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0z",
    "M14.65 17.25a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0z",
  ],
  motion: "pop",
  origin: [12, 12],
};
export const calculatorIcon: IconModel = {
  name: "calculator",
  body: ["M8 2.75h8a4 4 0 0 1 4 4v10.5a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4v-10.5a4 4 0 0 1 4-4z"],
  detail: "M8.25 12.25h0.01M12 12.25h0.01M8.25 16.75h0.01M12 16.75h0.01M15.75 12.25v4.5",
  spots: [
    "M8.6 6h6.8a1.2 1.2 0 0 1 1.2 1.2v0.2a1.2 1.2 0 0 1-1.2 1.2h-6.8a1.2 1.2 0 0 1-1.2-1.2v-0.2a1.2 1.2 0 0 1 1.2-1.2z",
  ],
  motion: "pop",
  origin: [12, 7.3],
};
export const numberIcon: IconModel = {
  name: "number",
  body: ["M6.75 4.5h10.5a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-7a4 4 0 0 1 4-4z"],
  peak: "M7 9.9L8.9 8.6v6.8M12.4 10.2a1.9 1.9 0 1 1 3.3 1.3l-3.4 3.9h4.1",
  motion: "draw",
};
export const textFieldIcon: IconModel = {
  name: "text-field",
  line: "M12.5 7H6a3.25 3.25 0 0 0-3.25 3.25v3.5A3.25 3.25 0 0 0 6 17h6.5M20 7.2a3.25 3.25 0 0 1 1.25 2.6v4.4A3.25 3.25 0 0 1 20 16.8M7 12h3.5",
  peak: "M16.25 4.5v15M14 3.75c1.2 0 2.25 0.3 2.25 1.5 0-1.2 1.05-1.5 2.25-1.5M14 20.25c1.2 0 2.25-0.3 2.25-1.5 0 1.2 1.05 1.5 2.25 1.5",
  motion: "blink",
  origin: [16.25, 12],
};
export const dateFieldIcon: IconModel = {
  name: "date-field",
  line: "M12.75 5H6A3.25 3.25 0 0 0 2.75 8.25v8.5A3.25 3.25 0 0 0 6 20h6.75M6.75 3v3.25M11.75 3v3.25M6.5 10.5h5.5",
  peak: "M17.75 7v11M15.5 6.25c1.2 0 2.25 0.3 2.25 1.5 0-1.2 1.05-1.5 2.25-1.5M15.5 18.75c1.2 0 2.25-0.3 2.25-1.5 0 1.2 1.05 1.5 2.25 1.5",
  motion: "blink",
  origin: [17.75, 12.5],
};
export const jsonIcon: IconModel = {
  name: "json",
  line: "M8.5 3.75H8A2.75 2.75 0 0 0 5.25 6.5v2.75A2.75 2.75 0 0 1 3 12a2.75 2.75 0 0 1 2.25 2.75v2.75A2.75 2.75 0 0 0 8 20.25h0.5M15.5 3.75h0.5a2.75 2.75 0 0 1 2.75 2.75v2.75A2.75 2.75 0 0 0 21 12a2.75 2.75 0 0 0-2.25 2.75v2.75A2.75 2.75 0 0 1 16 20.25h-0.5",
  spots: [
    "M8 12a1.4 1.4 0 1 0 2.8 0 1.4 1.4 0 1 0-2.8 0z",
    "M13.2 12a1.4 1.4 0 1 0 2.8 0 1.4 1.4 0 1 0-2.8 0z",
  ],
  motion: "rise",
};
export const imageIcon: IconModel = {
  name: "image",
  body: ["M6.75 3.75h10.5a4 4 0 0 1 4 4v8.5a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-8.5a4 4 0 0 1 4-4z"],
  detail: "M5.4 16.4l3-3a2.4 2.4 0 0 1 3.4 0l4.2 4.2",
  spots: ["M14 8.9a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 1 0-3.8 0z"],
  motion: "rise",
};
export const cameraIcon: IconModel = {
  name: "camera",
  body: [
    "M6 7h1.1a2 2 0 0 0 1.7-0.95l0.75-1.2A2 2 0 0 1 11.25 3.9h1.5a2 2 0 0 1 1.7 0.95l0.75 1.2a2 2 0 0 0 1.7 0.95H18a3.25 3.25 0 0 1 3.25 3.25v6.5A3.25 3.25 0 0 1 18 20H6a3.25 3.25 0 0 1-3.25-3.25v-6.5A3.25 3.25 0 0 1 6 7z",
  ],
  spots: ["M8.9 13.2a3.1 3.1 0 1 0 6.2 0 3.1 3.1 0 1 0-6.2 0z"],
  motion: "pop",
  origin: [12, 13.2],
};
export const videoIcon: IconModel = {
  name: "video",
  body: ["M6.75 4.5h10.5a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-7a4 4 0 0 1 4-4z"],
  spots: [
    "M10 9.4v5.2a0.85 0.85 0 0 0 1.3 0.72l4.1-2.6a0.85 0.85 0 0 0 0-1.44l-4.1-2.6a0.85 0.85 0 0 0-1.3 0.72z",
  ],
  motion: "pop",
  origin: [12.4, 12],
};
export const videoOffIcon: IconModel = {
  name: "video-off",
  body: ["M6.75 4.5h10.5a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-7a4 4 0 0 1 4-4z"],
  peak: "M3.5 3.5l17 17",
  motion: "draw",
};
export const microphoneIcon: IconModel = {
  name: "microphone",
  body: [
    "M12 2.75h0a3.5 3.5 0 0 1 3.5 3.5v4.5a3.5 3.5 0 0 1-3.5 3.5h0a3.5 3.5 0 0 1-3.5-3.5v-4.5a3.5 3.5 0 0 1 3.5-3.5z",
  ],
  peak: "M4.75 11a7.25 7.25 0 0 0 14.5 0M12 18.4v2.6",
  motion: "dip",
};
export const microphoneOffIcon: IconModel = {
  name: "microphone-off",
  body: [
    "M12 2.75h0a3.5 3.5 0 0 1 3.5 3.5v4.5a3.5 3.5 0 0 1-3.5 3.5h0a3.5 3.5 0 0 1-3.5-3.5v-4.5a3.5 3.5 0 0 1 3.5-3.5z",
  ],
  line: "M4.75 11a7.25 7.25 0 0 0 14.5 0M12 18.4v2.6",
  peak: "M3.5 3.5l17 17",
  motion: "draw",
};
export const volumeIcon: IconModel = {
  name: "volume",
  body: [
    "M3 10.5A1.75 1.75 0 0 1 4.75 8.75h2.1L11 5.2a0.95 0.95 0 0 1 1.55 0.75v12.1a0.95 0.95 0 0 1-1.55 0.75l-4.15-3.55h-2.1A1.75 1.75 0 0 1 3 13.5z",
  ],
  peak: "M16 9a4.6 4.6 0 0 1 0 6M19 6.25a8.4 8.4 0 0 1 0 11.5",
  motion: "draw",
};
export const volumeOffIcon: IconModel = {
  name: "volume-off",
  body: [
    "M3 10.5A1.75 1.75 0 0 1 4.75 8.75h2.1L11 5.2a0.95 0.95 0 0 1 1.55 0.75v12.1a0.95 0.95 0 0 1-1.55 0.75l-4.15-3.55h-2.1A1.75 1.75 0 0 1 3 13.5z",
  ],
  peak: "M16 9.5l5 5M21 9.5l-5 5",
  motion: "pop",
  origin: [18.5, 12],
};
export const headphonesIcon: IconModel = {
  name: "headphones",
  line: "M3.75 14.5V12a8.25 8.25 0 0 1 16.5 0v2.5",
  spots: [
    "M5.35 13.4h0.4a1.75 1.75 0 0 1 1.75 1.75v3.1a1.75 1.75 0 0 1-1.75 1.75h-0.4a1.75 1.75 0 0 1-1.75-1.75v-3.1a1.75 1.75 0 0 1 1.75-1.75z",
    "M18.25 13.4h0.4a1.75 1.75 0 0 1 1.75 1.75v3.1a1.75 1.75 0 0 1-1.75 1.75h-0.4a1.75 1.75 0 0 1-1.75-1.75v-3.1a1.75 1.75 0 0 1 1.75-1.75z",
  ],
  motion: "pop",
  origin: [12, 16],
};
export const musicIcon: IconModel = {
  name: "music",
  line: "M9.25 17.4V6.6a1.75 1.75 0 0 1 1.35-1.7l7.4-1.75a1 1 0 0 1 1.25 1V15",
  spots: [
    "M3.5 17.6a2.9 2.9 0 1 0 5.8 0 2.9 2.9 0 1 0-5.8 0z",
    "M13.5 15.4a2.9 2.9 0 1 0 5.8 0 2.9 2.9 0 1 0-5.8 0z",
  ],
  motion: "rise",
};
export const movieIcon: IconModel = {
  name: "movie",
  body: ["M6.75 3.75h10.5a4 4 0 0 1 4 4v8.5a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-8.5a4 4 0 0 1 4-4z"],
  detail: "M7.5 3.75v16.5M2.75 9.25H7.5M2.75 14.75H7.5",
  peak: "M12.25 9.25v5.5l4.5-2.75z",
  motion: "pop",
  origin: [14, 12],
};
export const playIcon: IconModel = {
  name: "play",
  spots: [
    "M5.9 6.49A1.6 1.6 0 0 1 8.35 5.13L17.17 10.64A1.6 1.6 0 0 1 17.17 13.36L8.35 18.87A1.6 1.6 0 0 1 5.9 17.51z",
  ],
  motion: "pop",
  origin: [11, 12],
};
export const pauseIcon: IconModel = {
  name: "pause",
  spots: [
    "M7 4h1a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-12a2 2 0 0 1 2-2z",
    "M16 4h1a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-12a2 2 0 0 1 2-2z",
  ],
  motion: "pop",
  origin: [12, 12],
};
export const stopIcon: IconModel = {
  name: "stop",
  spots: [
    "M8 4.5h8a3.5 3.5 0 0 1 3.5 3.5v8a3.5 3.5 0 0 1-3.5 3.5h-8a3.5 3.5 0 0 1-3.5-3.5v-8a3.5 3.5 0 0 1 3.5-3.5z",
  ],
  motion: "pop",
  origin: [12, 12],
};
export const recordIcon: IconModel = {
  name: "record",
  body: ["M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z"],
  spots: ["M7.4 12a4.6 4.6 0 1 0 9.2 0 4.6 4.6 0 1 0 -9.2 0z"],
  motion: "pop",
  origin: [12, 12],
};
export const skipNextIcon: IconModel = {
  name: "skip-next",
  line: "M19.25 5.25v13.5",
  spots: [
    "M4.5 7.99A1.6 1.6 0 0 1 6.95 6.63L13.37 10.64A1.6 1.6 0 0 1 13.37 13.36L6.95 17.37A1.6 1.6 0 0 1 4.5 16.01z",
  ],
  motion: "slide",
};
export const skipPreviousIcon: IconModel = {
  name: "skip-previous",
  line: "M4.75 5.25v13.5",
  spots: [
    "M17.05 6.64A1.6 1.6 0 0 1 19.5 7.99L19.5 16.01A1.6 1.6 0 0 1 17.05 17.36L10.66 13.36A1.6 1.6 0 0 1 10.66 10.64z",
  ],
  motion: "pop",
  origin: [14, 12],
};
export const fastForwardIcon: IconModel = {
  name: "fast-forward",
  body: [
    "M2.9 8.19A1.5 1.5 0 0 1 5.23 6.94L11 10.75A1.5 1.5 0 0 1 11 13.25L5.23 17.06A1.5 1.5 0 0 1 2.9 15.81z",
  ],
  spots: [
    "M12.4 8.19A1.5 1.5 0 0 1 14.73 6.94L20.5 10.75A1.5 1.5 0 0 1 20.5 13.25L14.73 17.06A1.5 1.5 0 0 1 12.4 15.81z",
  ],
  motion: "slide",
};
export const rewindIcon: IconModel = {
  name: "rewind",
  body: [
    "M21.1 15.81A1.5 1.5 0 0 1 18.77 17.06L13 13.25A1.5 1.5 0 0 1 13 10.75L18.77 6.94A1.5 1.5 0 0 1 21.1 8.19z",
  ],
  spots: [
    "M11.6 15.81A1.5 1.5 0 0 1 9.27 17.06L3.5 13.25A1.5 1.5 0 0 1 3.5 10.75L9.27 6.94A1.5 1.5 0 0 1 11.6 8.19z",
  ],
  motion: "pop",
  origin: [7, 12],
};
export const repeatIcon: IconModel = {
  name: "repeat",
  line: "M20.5 12.5v1a4 4 0 0 1-4 4H4M7.5 14l-3.5 3.5L7.5 21",
  peak: "M3.5 11.5v-1a4 4 0 0 1 4-4H20M16.5 3l3.5 3.5L16.5 10",
  motion: "slide",
};
export const shuffleIcon: IconModel = {
  name: "shuffle",
  line: "M3 6.75h2.4a5 5 0 0 1 4.1 2.15l4.4 6.2a5 5 0 0 0 4.1 2.15h2.75M17.75 14.25l3 3-3 3",
  peak: "M3 17.25h2.4a5 5 0 0 0 4.1-2.15l4.4-6.2A5 5 0 0 1 18 6.75h2.75M17.75 3.75l3 3-3 3",
  motion: "draw",
};
export const captionIcon: IconModel = {
  name: "caption",
  body: ["M6.75 3.75h10.5a4 4 0 0 1 4 4v8.5a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-8.5a4 4 0 0 1 4-4z"],
  peak: "M6.5 12h4.25M14 12h3.5M6.5 15.75h2.25M12 15.75h5.5",
  motion: "draw",
};
export const screenShareIcon: IconModel = {
  name: "screen-share",
  body: [
    "M6.5 3.5h11a3.75 3.75 0 0 1 3.75 3.75v5.75a3.75 3.75 0 0 1-3.75 3.75h-11a3.75 3.75 0 0 1-3.75-3.75v-5.75a3.75 3.75 0 0 1 3.75-3.75z",
  ],
  line: "M8 20.5h8",
  peak: "M12 13.1V7.2M9.4 9.6L12 7l2.6 2.6",
  motion: "rise",
};
export const desktopIcon: IconModel = {
  name: "desktop",
  body: [
    "M6.5 3.5h11a3.75 3.75 0 0 1 3.75 3.75v5.75a3.75 3.75 0 0 1-3.75 3.75h-11a3.75 3.75 0 0 1-3.75-3.75v-5.75a3.75 3.75 0 0 1 3.75-3.75z",
  ],
  peak: "M8 20.5h8",
  motion: "draw",
};
export const mobileIcon: IconModel = {
  name: "mobile",
  body: [
    "M9.5 2.75h5a3.5 3.5 0 0 1 3.5 3.5v11.5a3.5 3.5 0 0 1-3.5 3.5h-5a3.5 3.5 0 0 1-3.5-3.5v-11.5a3.5 3.5 0 0 1 3.5-3.5z",
  ],
  peak: "M10.75 17.25h2.5",
  motion: "draw",
};
export const tabletIcon: IconModel = {
  name: "tablet",
  body: [
    "M7.5 2.75h9a3.75 3.75 0 0 1 3.75 3.75v11a3.75 3.75 0 0 1-3.75 3.75h-9a3.75 3.75 0 0 1-3.75-3.75v-11a3.75 3.75 0 0 1 3.75-3.75z",
  ],
  peak: "M10 17.25h4",
  motion: "draw",
};
export const keyboardIcon: IconModel = {
  name: "keyboard",
  body: [
    "M6.5 5.5h11a3.75 3.75 0 0 1 3.75 3.75v5.5a3.75 3.75 0 0 1-3.75 3.75h-11a3.75 3.75 0 0 1-3.75-3.75v-5.5a3.75 3.75 0 0 1 3.75-3.75z",
  ],
  detail: "M6.75 9.75h0.01M10.25 9.75h0.01M13.75 9.75h0.01M17.25 9.75h0.01",
  peak: "M8 14.4h8",
  motion: "draw",
};
export const wifiIcon: IconModel = {
  name: "wifi",
  line: "M2.75 9.75a13.2 13.2 0 0 1 18.5 0M6.1 13.4a8.4 8.4 0 0 1 11.8 0",
  spots: ["M10.25 18.25a1.75 1.75 0 1 0 3.5 0 1.75 1.75 0 1 0-3.5 0z"],
  motion: "pop",
  origin: [12, 18.25],
};
export const wifiOffIcon: IconModel = {
  name: "wifi-off",
  body: [],
  line: "M2.75 9.75a13.2 13.2 0 0 1 18.5 0M6.1 13.4a8.4 8.4 0 0 1 11.8 0M11.5 18.4a0.5 0.5 0 1 0 1 0 0.5 0.5 0 1 0-1 0z",
  peak: "M3.5 3.5l17 17",
  motion: "draw",
};
export const powerIcon: IconModel = {
  name: "power",
  line: "M7.2 5.7a8.4 8.4 0 1 0 9.6 0",
  peak: "M12 2.75v8.5",
  motion: "dip",
};
export const batteryIcon: IconModel = {
  name: "battery",
  body: [
    "M6.25 6.5h8.75a3.5 3.5 0 0 1 3.5 3.5v4a3.5 3.5 0 0 1-3.5 3.5h-8.75a3.5 3.5 0 0 1-3.5-3.5v-4a3.5 3.5 0 0 1 3.5-3.5z",
  ],
  line: "M21.4 10.75v2.5",
  spots: [
    "M7.05 9.5h3.4a1.3 1.3 0 0 1 1.3 1.3v2.4a1.3 1.3 0 0 1-1.3 1.3h-3.4a1.3 1.3 0 0 1-1.3-1.3v-2.4a1.3 1.3 0 0 1 1.3-1.3z",
  ],
  motion: "slide",
};
export const lockIcon: IconModel = {
  name: "lock",
  body: [
    "M7.25 10.25h9.5a3.5 3.5 0 0 1 3.5 3.5v3.75a3.5 3.5 0 0 1-3.5 3.5h-9.5a3.5 3.5 0 0 1-3.5-3.5v-3.75a3.5 3.5 0 0 1 3.5-3.5z",
  ],
  line: "M7.75 10.25V7.2a4.25 4.25 0 0 1 8.5 0v3.05",
  spots: ["M10.3 15.6a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0z"],
  motion: "pop",
  origin: [12, 15.6],
};
export const unlockIcon: IconModel = {
  name: "unlock",
  body: [
    "M7.25 10.25h9.5a3.5 3.5 0 0 1 3.5 3.5v3.75a3.5 3.5 0 0 1-3.5 3.5h-9.5a3.5 3.5 0 0 1-3.5-3.5v-3.75a3.5 3.5 0 0 1 3.5-3.5z",
  ],
  line: "M7.75 10.25V7.2a4.25 4.25 0 0 1 8.2-1.6",
  spots: ["M10.3 15.6a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0z"],
  motion: "pop",
  origin: [12, 15.6],
};
export const protectionIcon: IconModel = {
  name: "protection",
  body: [
    "M12 2.9c0.35 0 0.7 0.08 1 0.25l5.6 2.5A2.4 2.4 0 0 1 20 7.85c0.1 6-2.2 10.65-7 13a2.2 2.2 0 0 1-2 0C6.2 18.5 3.9 13.85 4 7.85a2.4 2.4 0 0 1 1.4-2.2l5.6-2.5c0.3-0.17 0.65-0.25 1-0.25z",
  ],
  spots: [
    "M12.5 7.2a0.9 0.9 0 0 1 1.25-0.8l1.9 0.85a0.9 0.9 0 0 1 0.5 0.75c0.1 3.4-0.9 6.1-2.6 7.7a0.65 0.65 0 0 1-1.05-0.5z",
  ],
  motion: "pop",
  origin: [12, 12],
};
export const keyIcon: IconModel = {
  name: "key",
  line: "M11.2 12.8l8.8-8.8M16.6 7.4l3.1 3.1",
  peak: "M3.5 16.1a4.4 4.4 0 1 0 8.8 0 4.4 4.4 0 1 0 -8.8 0z",
  motion: "sweep",
  origin: [8, 16],
  moves: "all",
};
export const fingerprintIcon: IconModel = {
  name: "fingerprint",
  line: "M4.6 7.6a9 9 0 0 1 14.8 0M3.6 14.8a11 11 0 0 0 0.2-3M20.3 11.6c0.15 2 0 3.9-0.4 5.6M7.6 19.6c0.5-1.4 0.75-3 0.75-4.9v-2.2a3.65 3.65 0 0 1 7.3 0v1.7c0 2.4-0.3 4.6-1 6.4",
  peak: "M12 12.4v2.5c0 2.3-0.35 4.3-1.05 5.9",
  motion: "draw",
};
export const passwordIcon: IconModel = {
  name: "password",
  body: [
    "M6.5 6h11a3.75 3.75 0 0 1 3.75 3.75v4.5a3.75 3.75 0 0 1-3.75 3.75h-11a3.75 3.75 0 0 1-3.75-3.75v-4.5a3.75 3.75 0 0 1 3.75-3.75z",
  ],
  spots: [
    "M5.9 12a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0z",
    "M10.5 12a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0z",
    "M15.1 12a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0z",
  ],
  motion: "rise",
};
export const serverIcon: IconModel = {
  name: "server",
  body: [
    "M5.35 3.5h13.3a2.6 2.6 0 0 1 2.6 2.6v2.05a2.6 2.6 0 0 1-2.6 2.6h-13.3a2.6 2.6 0 0 1-2.6-2.6v-2.05a2.6 2.6 0 0 1 2.6-2.6z",
    "M5.35 13.25h13.3a2.6 2.6 0 0 1 2.6 2.6v2.05a2.6 2.6 0 0 1-2.6 2.6h-13.3a2.6 2.6 0 0 1-2.6-2.6v-2.05a2.6 2.6 0 0 1 2.6-2.6z",
  ],
  detail: "M12.5 7.1h4.75M12.5 16.9h4.75",
  spots: [
    "M5.75 7.1a1.25 1.25 0 1 0 2.5 0 1.25 1.25 0 1 0-2.5 0z",
    "M5.75 16.9a1.25 1.25 0 1 0 2.5 0 1.25 1.25 0 1 0-2.5 0z",
  ],
  motion: "blink",
  origin: [7, 12],
};
export const cloudIcon: IconModel = {
  name: "cloud",
  body: ["M6.9 19.25a4.3 4.3 0 0 1-0.6-8.55 5.9 5.9 0 0 1 11.4-0.4 4.5 4.5 0 0 1-0.6 8.95z"],
  motion: "slide",
  moves: "all",
};
export const cloudUploadIcon: IconModel = {
  name: "cloud-upload",
  line: "M6.8 17.9a4.15 4.15 0 0 1-0.1-8.3 5.7 5.7 0 0 1 10.9-0.3 4.35 4.35 0 0 1-0.1 8.6",
  peak: "M12 20.75V12.3M8.9 15.2l3.1-3.1 3.1 3.1",
  motion: "rise",
};
export const codeIcon: IconModel = {
  name: "code",
  line: "M7.75 6.5L2.75 12l5 5.5M16.25 6.5l5 5.5-5 5.5",
  peak: "M13.4 4.75l-2.8 14.5",
  motion: "draw",
};
export const terminalIcon: IconModel = {
  name: "terminal",
  body: ["M6.75 3.75h10.5a4 4 0 0 1 4 4v8.5a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-8.5a4 4 0 0 1 4-4z"],
  peak: "M7 9l3 3-3 3M12.75 15.25h4",
  motion: "draw",
};
export const bugIcon: IconModel = {
  name: "bug",
  body: ["M12 7a5 5 0 0 1 5 5v3.25a5 5 0 0 1-10 0V12a5 5 0 0 1 5-5z"],
  line: "M8.75 7.6V6.25a3.25 3.25 0 0 1 6.5 0V7.6M3.25 13.25H7M17 13.25h3.75M4.25 6.75l3.3 2.9M19.75 6.75l-3.3 2.9M4.25 20l3.4-2.4M19.75 20l-3.4-2.4",
  peak: "M12 12.2v4",
  motion: "draw",
};
export const gitBranchIcon: IconModel = {
  name: "git-branch",
  body: [
    "M3.85 5.25a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 1 0-4.8 0z",
    "M3.85 19a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 1 0-4.8 0z",
  ],
  line: "M6.25 7.65v8.95M17.75 11.1a2.4 2.4 0 0 1-2.4 2.4H6.25",
  spots: ["M15.15 5.25a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0z"],
  motion: "pop",
  origin: [17.75, 5.25],
};
export const gitCommitIcon: IconModel = {
  name: "git-commit",
  line: "M2.75 12h18.5",
  spots: ["M8.1 12a3.9 3.9 0 1 0 7.8 0 3.9 3.9 0 1 0-7.8 0z"],
  motion: "pop",
  origin: [12, 12],
};
export const gitPullRequestIcon: IconModel = {
  name: "git-pull-request",
  body: [
    "M3.85 5.25a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 1 0-4.8 0z",
    "M3.85 18.75a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 1 0-4.8 0z",
  ],
  line: "M6.25 7.65v8.7M12.25 5.25h2.5a3 3 0 0 1 3 3v4.5M14.6 2.6L12 5.25l2.6 2.65",
  spots: ["M15.15 18.5a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0z"],
  motion: "pop",
  origin: [17.75, 18.5],
};
export const packageIcon: IconModel = {
  name: "package",
  body: [
    "M10.92 2.61A2.2 2.2 0 0 1 13.08 2.61L19.78 6.37A2.2 2.2 0 0 1 20.9 8.29L20.9 15.71A2.2 2.2 0 0 1 19.78 17.63L13.08 21.39A2.2 2.2 0 0 1 10.92 21.39L4.22 17.63A2.2 2.2 0 0 1 3.1 15.71L3.1 8.29A2.2 2.2 0 0 1 4.22 6.37z",
  ],
  detail: "M3.7 7.5L12 12.2l8.3-4.7M12 12.2v9",
  peak: "M7.5 5.1l8.6 4.8v3.2",
  motion: "draw",
};
export const apiIcon: IconModel = {
  name: "api",
  body: ["M6.75 5.5h10.5a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-5a4 4 0 0 1 4-4z"],
  peak: "M6.25 14.75L8 9.25l1.75 5.5M12.6 14.75v-5.5h1.25a1.7 1.7 0 0 1 0 3.4H12.6M17.6 9.25v5.5",
  peakWidth: 1.5,
  motion: "draw",
};
export const processorIcon: IconModel = {
  name: "processor",
  body: [
    "M8.75 5.25h6.5a3.5 3.5 0 0 1 3.5 3.5v6.5a3.5 3.5 0 0 1-3.5 3.5h-6.5a3.5 3.5 0 0 1-3.5-3.5v-6.5a3.5 3.5 0 0 1 3.5-3.5z",
  ],
  line: "M9 2.4v0.9M15 2.4v0.9M9 20.7v0.9M15 20.7v0.9M2.4 9h0.9M2.4 15h0.9M20.7 9h0.9M20.7 15h0.9",
  spots: [
    "M11.1 9.6h1.8a1.5 1.5 0 0 1 1.5 1.5v1.8a1.5 1.5 0 0 1-1.5 1.5h-1.8a1.5 1.5 0 0 1-1.5-1.5v-1.8a1.5 1.5 0 0 1 1.5-1.5z",
  ],
  motion: "pop",
  origin: [12, 12],
};
export const integrationIcon: IconModel = {
  name: "integration",
  body: ["M7 9.25h10v2.5a5 5 0 0 1-10 0z"],
  line: "M9.25 3.5v5.75M14.75 3.5v5.75",
  peak: "M12 19.9v1.4",
  motion: "draw",
};
export const qrCodeIcon: IconModel = {
  name: "qr-code",
  body: [
    "M5.25 3.25h2.75a2 2 0 0 1 2 2v2.75a2 2 0 0 1-2 2h-2.75a2 2 0 0 1-2-2v-2.75a2 2 0 0 1 2-2z",
    "M16 3.25h2.75a2 2 0 0 1 2 2v2.75a2 2 0 0 1-2 2h-2.75a2 2 0 0 1-2-2v-2.75a2 2 0 0 1 2-2z",
    "M5.25 14h2.75a2 2 0 0 1 2 2v2.75a2 2 0 0 1-2 2h-2.75a2 2 0 0 1-2-2v-2.75a2 2 0 0 1 2-2z",
  ],
  peak: "M14 14.25v2.5M17.4 20.75h3.35v-2.5M20.75 14.25v0.01M14 20.75v0.01",
  motion: "draw",
};
export const webhookIcon: IconModel = {
  name: "webhook",
  body: ["M3.25 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0z", "M14.75 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0z"],
  line: "M9.25 17h5.5M7.8 14.4l2.6-4.5M16.2 14.4l-3-5.2",
  spots: ["M9 6.25a3 3 0 1 0 6 0 3 3 0 1 0-6 0z"],
  motion: "pop",
  origin: [12, 6.25],
};
export const deployIcon: IconModel = {
  name: "deploy",
  body: [
    "M11.38 10.11A1.4 1.4 0 0 1 12.62 10.11L19.36 13.45A1.4 1.4 0 0 1 19.36 15.95L12.62 19.29A1.4 1.4 0 0 1 11.38 19.29L4.64 15.95A1.4 1.4 0 0 1 4.64 13.45z",
  ],
  peak: "M12 13.4V3.2M8.4 6.7L12 3.1l3.6 3.6",
  motion: "rise",
};
export const logIcon: IconModel = {
  name: "log",
  line: "M8.5 5h12M8.5 12h12M8.5 19h7",
  peak: "M3.75 3.75v2.5M3.75 10.75v2.5M3.75 17.75v2.5",
  motion: "draw",
};
export const auditIcon: IconModel = {
  name: "audit",
  body: [
    "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
  ],
  spots: ["M9.3 12.4a2.9 2.9 0 1 0 5.8 0 2.9 2.9 0 1 0-5.8 0z"],
  peak: "M14.6 14.9l1.4 1.5",
  motion: "pop",
  origin: [12.2, 12.4],
};
export const testIcon: IconModel = {
  name: "test",
  body: ["M9.75 3.25h4.5v5.5l4.9 8.35a2.5 2.5 0 0 1-2.15 3.75H7a2.5 2.5 0 0 1-2.15-3.75l4.9-8.35z"],
  line: "M8.25 3.25h7.5",
  peak: "M10 16.2h4",
  motion: "swing",
  origin: [12, 3.25],
  moves: "all",
};
export const layersIcon: IconModel = {
  name: "layers",
  line: "M4 13l7 3.45a2.3 2.3 0 0 0 2 0L20 13M4 17.25l7 3.45a2.3 2.3 0 0 0 2 0l7-3.45",
  spots: [
    "M11 3.5a2.3 2.3 0 0 1 2 0l6.6 3.2a1.2 1.2 0 0 1 0 2.2L13 12.1a2.3 2.3 0 0 1-2 0L4.4 8.9a1.2 1.2 0 0 1 0-2.2z",
  ],
  motion: "rise",
};
export const calendarIcon: IconModel = {
  name: "calendar",
  body: [
    "M7 4.75h10a3.75 3.75 0 0 1 3.75 3.75v8.5a3.75 3.75 0 0 1-3.75 3.75h-10a3.75 3.75 0 0 1-3.75-3.75v-8.5a3.75 3.75 0 0 1 3.75-3.75z",
  ],
  line: "M8 2.75v3.5M16 2.75v3.5",
  detail: "M7 10.25h10",
  spots: [
    "M13.8 13.25h2a1.4 1.4 0 0 1 1.4 1.4v1.3a1.4 1.4 0 0 1-1.4 1.4h-2a1.4 1.4 0 0 1-1.4-1.4v-1.3a1.4 1.4 0 0 1 1.4-1.4z",
  ],
  motion: "pop",
  origin: [14.8, 15.25],
};
export const calendarAddIcon: IconModel = {
  name: "calendar-add",
  body: [
    "M7 4.75h10a3.75 3.75 0 0 1 3.75 3.75v8.5a3.75 3.75 0 0 1-3.75 3.75h-10a3.75 3.75 0 0 1-3.75-3.75v-8.5a3.75 3.75 0 0 1 3.75-3.75z",
  ],
  line: "M8 2.75v3.5M16 2.75v3.5",
  detail: "M7 10.15h10",
  peak: "M12 13.15v4.6M9.7 15.45h4.6",
  motion: "pop",
  origin: [12, 15.6],
};
export const clockIcon: IconModel = {
  name: "clock",
  body: ["M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z"],
  peak: "M12 6.75V12l3.5 2.2",
  motion: "draw",
};
export const historyIcon: IconModel = {
  name: "history",
  line: "M4.4 7.6A8.9 8.9 0 1 1 3.1 12M3.75 3.25V7.9h4.65",
  peak: "M12.2 7.5v4.75l3.1 2",
  motion: "draw",
};
export const alarmIcon: IconModel = {
  name: "alarm",
  body: ["M4.25 13a7.75 7.75 0 1 0 15.5 0 7.75 7.75 0 1 0-15.5 0z"],
  line: "M3 6.75L6.25 4M21 6.75L17.75 4",
  peak: "M12 9.1V13l2.6 1.7",
  motion: "swing",
  origin: [12, 13],
  moves: "all",
};
export const waitIcon: IconModel = {
  name: "wait",
  body: [
    "M6.5 3.25h11v3.1a4.5 4.5 0 0 1-1.6 3.45L13.3 12l2.6 2.2a4.5 4.5 0 0 1 1.6 3.45v3.1h-11v-3.1a4.5 4.5 0 0 1 1.6-3.45l2.6-2.2-2.6-2.2a4.5 4.5 0 0 1-1.6-3.45z",
  ],
  peak: "M10.6 17.4h2.8",
  motion: "draw",
};
export const timelineIcon: IconModel = {
  name: "timeline",
  body: [
    "M4.75 3h6a2 2 0 0 1 2 2v0a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2v0a2 2 0 0 1 2-2z",
    "M13.25 17h6a2 2 0 0 1 2 2v0a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2v0a2 2 0 0 1 2-2z",
  ],
  spots: ["M8.5 10h7a2 2 0 0 1 2 2v0a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v0a2 2 0 0 1 2-2z"],
  motion: "slide",
};
export const milestoneIcon: IconModel = {
  name: "milestone",
  line: "M2.5 12h19",
  spots: [
    "M10.7 7.9a1.85 1.85 0 0 1 2.6 0l2.8 2.8a1.85 1.85 0 0 1 0 2.6l-2.8 2.8a1.85 1.85 0 0 1-2.6 0l-2.8-2.8a1.85 1.85 0 0 1 0-2.6z",
  ],
  motion: "pop",
  origin: [12, 12],
};
export const dependencyIcon: IconModel = {
  name: "dependency",
  body: [
    "M4.95 3h4.6a2.2 2.2 0 0 1 2.2 2.2v1.6a2.2 2.2 0 0 1 -2.2 2.2h-4.6a2.2 2.2 0 0 1 -2.2 -2.2v-1.6a2.2 2.2 0 0 1 2.2 -2.2z",
    "M4.95 15h4.6a2.2 2.2 0 0 1 2.2 2.2v1.6a2.2 2.2 0 0 1 -2.2 2.2h-4.6a2.2 2.2 0 0 1 -2.2 -2.2v-1.6a2.2 2.2 0 0 1 2.2 -2.2z",
  ],
  peak: "M15.2 18h2.05a3.75 3.75 0 0 0 3.75-3.75v-4.5a3.75 3.75 0 0 0-3.75-3.75h-2.3M17.1 3.6l-2.4 2.4 2.4 2.4",
  motion: "draw",
};
export const taskIcon: IconModel = {
  name: "task",
  line: "M2.75 12.5a8.5 8.5 0 1 0 17 0 8.5 8.5 0 1 0-17 0z",
  peak: "M8 11.9l3.1 3.1L20.75 5",
  motion: "draw",
};
export const subtaskIcon: IconModel = {
  name: "subtask",
  body: [
    "M4.65 3h1.95a1.9 1.9 0 0 1 1.9 1.9v1.95a1.9 1.9 0 0 1 -1.9 1.9h-1.95a1.9 1.9 0 0 1 -1.9 -1.9v-1.95a1.9 1.9 0 0 1 1.9 -1.9z",
  ],
  line: "M12 5.85h8.75M5.6 8.75v5.95a3 3 0 0 0 2.35 2.95",
  spots: ["M13.5 14.65h2a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2v-2a2 2 0 0 1 2 -2z"],
  motion: "pop",
  origin: [14.5, 17.65],
};
export const kanbanIcon: IconModel = {
  name: "kanban",
  body: [
    "M5.1 3.5h0.6a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-0.6a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2z",
    "M18.3 3.5h0.6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-0.6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z",
  ],
  spots: ["M11.8 3.5h0.4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-0.4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2z"],
  motion: "dip",
};
export const deadlineIcon: IconModel = {
  name: "deadline",
  line: "M10.8 20.15A8.25 8.25 0 1 1 19.9 9.9M11.75 7.5V12l1.9 1.25",
  spots: ["M17.05 18.25a1.35 1.35 0 1 0 2.7 0 1.35 1.35 0 1 0-2.7 0z"],
  peak: "M18.4 12.9v1.9",
  motion: "rise",
};
export const priorityIcon: IconModel = {
  name: "priority",
  line: "M4 20v-4M9.35 20v-7.5",
  spots: [
    "M14.6 8.75h0.2a1.2 1.2 0 0 1 1.2 1.2v9.7a1.2 1.2 0 0 1-1.2 1.2h-0.2a1.2 1.2 0 0 1-1.2-1.2v-9.7a1.2 1.2 0 0 1 1.2-1.2z",
    "M19.95 3.75h0.2a1.2 1.2 0 0 1 1.2 1.2v14.7a1.2 1.2 0 0 1-1.2 1.2h-0.2a1.2 1.2 0 0 1-1.2-1.2v-14.7a1.2 1.2 0 0 1 1.2-1.2z",
  ],
  motion: "grow",
  origin: [17, 20.75],
};
export const goalIcon: IconModel = {
  name: "goal",
  body: [
    "M2.75 20.25L9.4 10.3a1.6 1.6 0 0 1 2.7 0l1.4 2.2 0.9-1.1a1.5 1.5 0 0 1 2.5 0l3.85 6.9a1.6 1.6 0 0 1-1.4 2.4z",
  ],
  peak: "M10.75 6.6V2.4l5.25 2.1-5.25 2.1",
  peakWidth: 1.8,
  motion: "rise",
};
export const launchIcon: IconModel = {
  name: "launch",
  body: [
    "M19.9 3.3a0.9 0.9 0 0 1 0.85 0.85c0.25 4.9-1.65 8.7-6.2 11.5l-1.2 0.7a1.4 1.4 0 0 1-1.7-0.2l-3.8-3.8a1.4 1.4 0 0 1-0.2-1.7l0.7-1.2C11.2 4.95 15 3.05 19.9 3.3z",
  ],
  line: "M8.2 9.6H5.3a1 1 0 0 0-0.85 0.5l-1.6 2.75M14.4 15.8v2.9a1 1 0 0 1-0.5 0.85l-2.75 1.6",
  spots: ["M13.3 9a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0z"],
  peak: "M6.4 16.1c-1.6 0.6-2.6 2.2-2.9 4.4 2.2-0.3 3.8-1.3 4.4-2.9",
  motion: "fly",
  moves: "all",
};
export const streakIcon: IconModel = {
  name: "streak",
  body: [
    "M12.6 2.9c0.5 3.6 5.9 5.5 5.9 11.2a6.6 6.6 0 0 1-13.2 0.1c0-2.6 1.2-4.3 2.3-5.6 0.5-0.6 1.3-0.3 1.5 0.4 0.3 1 0.8 1.6 1.5 1.9C10.3 7.6 10.3 5 11.4 3c0.3-0.55 1.1-0.6 1.2-0.1z",
  ],
  peak: "M9.4 15.4a2.75 2.75 0 0 0 2.75 2.4",
  motion: "draw",
};
export const achievementIcon: IconModel = {
  name: "achievement",
  body: ["M5.5 9.25a6.5 6.5 0 1 0 13 0 6.5 6.5 0 1 0-13 0z"],
  line: "M8.3 14.6L6.9 20.4a0.7 0.7 0 0 0 1 0.8L12 19l4.1 2.2a0.7 0.7 0 0 0 1-0.8l-1.4-5.8",
  spots: [
    "M11.54 6.77A0.5 0.5 0 0 1 12.46 6.77L12.93 7.82A0.3 0.3 0 0 0 13.17 7.99L14.32 8.12A0.5 0.5 0 0 1 14.6 8.99L13.74 9.76A0.3 0.3 0 0 0 13.65 10.04L13.89 11.17A0.5 0.5 0 0 1 13.15 11.71L12.15 11.14A0.3 0.3 0 0 0 11.85 11.14L10.85 11.71A0.5 0.5 0 0 1 10.11 11.17L10.35 10.04A0.3 0.3 0 0 0 10.26 9.76L9.4 8.99A0.5 0.5 0 0 1 9.68 8.12L10.83 7.99A0.3 0.3 0 0 0 11.07 7.82z",
  ],
  motion: "swing",
  origin: [12, 2.75],
  moves: "all",
};
export const recurringIcon: IconModel = {
  name: "recurring",
  line: "M3.6 9.5a8.75 8.75 0 0 1 15.6-2.4M19.75 3.25v4.1h-4.1M20.4 14.5a8.75 8.75 0 0 1-15.6 2.4M4.25 20.75v-4.1h4.1",
  spots: ["M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0z"],
  motion: "pop",
  origin: [12, 12],
};
export const bagIcon: IconModel = {
  name: "bag",
  body: [
    "M7.4 3.75h9.2a2.6 2.6 0 0 1 2.6 2.35l1 11.5a2.9 2.9 0 0 1-2.9 3.15H6.7a2.9 2.9 0 0 1-2.9-3.15l1-11.5a2.6 2.6 0 0 1 2.6-2.35z",
  ],
  peak: "M8.5 8.75a3.5 3.5 0 0 0 7 0",
  motion: "dip",
};
export const paymentIcon: IconModel = {
  name: "payment",
  body: [
    "M6.25 4.75h11.5a3.75 3.75 0 0 1 3.75 3.75v7a3.75 3.75 0 0 1-3.75 3.75h-11.5a3.75 3.75 0 0 1-3.75-3.75v-7a3.75 3.75 0 0 1 3.75-3.75z",
  ],
  detail: "M2.5 9.5h19",
  spots: [
    "M7.2 12.6h2.8a1.2 1.2 0 0 1 1.2 1.2v1a1.2 1.2 0 0 1-1.2 1.2h-2.8a1.2 1.2 0 0 1-1.2-1.2v-1a1.2 1.2 0 0 1 1.2-1.2z",
  ],
  motion: "slide",
};
export const receiptIcon: IconModel = {
  name: "receipt",
  body: [
    "M5.25 4.6A1.6 1.6 0 0 1 6.85 3h10.3a1.6 1.6 0 0 1 1.6 1.6v15.2a0.8 0.8 0 0 1-1.25 0.65l-1.7-1.15-1.9 1.3-1.9-1.3-1.9 1.3-1.9-1.3-1.7 1.15a0.8 0.8 0 0 1-1.25-0.65z",
  ],
  peak: "M9 7.75h6M9 12h6",
  motion: "draw",
};
export const walletIcon: IconModel = {
  name: "wallet",
  body: [
    "M5.75 5h11A2.75 2.75 0 0 1 19.5 7.75V8.5a2.25 2.25 0 0 1 1.75 2.2v6.55A2.75 2.75 0 0 1 18.5 20H5.75a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z",
  ],
  detail: "M6.5 8.75h8",
  spots: ["M15.4 14.2a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0z"],
  motion: "pop",
  origin: [16.9, 14.2],
};
export const giftIcon: IconModel = {
  name: "gift",
  body: [
    "M4 11h16v6.5A3.25 3.25 0 0 1 16.75 20.75h-9.5A3.25 3.25 0 0 1 4 17.5z",
    "M4.35 6.75h15.3a1.6 1.6 0 0 1 1.6 1.6v1.05a1.6 1.6 0 0 1-1.6 1.6h-15.3a1.6 1.6 0 0 1-1.6-1.6v-1.05a1.6 1.6 0 0 1 1.6-1.6z",
  ],
  peak: "M12 11v9.75M12 6.75C9.6 6.75 7 6.2 7 4.5c0-1 0.8-1.75 1.85-1.75C10.8 2.75 12 5 12 6.75zM12 6.75c2.4 0 5-0.55 5-2.25 0-1-0.8-1.75-1.85-1.75C13.2 2.75 12 5 12 6.75z",
  motion: "rise",
};
export const deliveryIcon: IconModel = {
  name: "delivery",
  body: [
    "M2.75 7.25a2.5 2.5 0 0 1 2.5-2.5h7a2.5 2.5 0 0 1 2.5 2.5v9.5h-9.5a2.5 2.5 0 0 1-2.5-2.5z",
    "M14.75 9h2.4a2.5 2.5 0 0 1 2.1 1.15l1.5 2.3a2.5 2.5 0 0 1 0.4 1.35v1.2a1.75 1.75 0 0 1-1.75 1.75h-4.65z",
  ],
  spots: [
    "M5.1 17.75a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 1 0-3.8 0z",
    "M15.2 17.75a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 1 0-3.8 0z",
  ],
  motion: "drive",
  moves: "all",
};
export const dollarIcon: IconModel = {
  name: "dollar",
  body: ["M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z"],
  peak: "M14.7 9.7c-0.3-1.1-1.35-1.7-2.7-1.7-1.6 0-2.75 0.8-2.75 2 0 3 5.5 1.3 5.5 4.2 0 1.2-1.15 2-2.75 2-1.35 0-2.4-0.6-2.7-1.7M12 6.3V8M12 16.2v1.7",
  peakWidth: 1.8,
  motion: "draw",
};
export const invoiceIcon: IconModel = {
  name: "invoice",
  body: [
    "M4.5 6.25a3.25 3.25 0 0 1 3.25-3.25h5.1a3 3 0 0 1 2.12 0.88l3.65 3.65a3 3 0 0 1 0.88 2.12v8.1a3.25 3.25 0 0 1-3.25 3.25h-8.5a3.25 3.25 0 0 1-3.25-3.25z",
  ],
  detail: "M8.25 7.25h3",
  peak: "M14.2 11.9c-0.3-0.8-1.1-1.2-2.2-1.2-1.3 0-2.2 0.6-2.2 1.5 0 2.2 4.4 1 4.4 3.1 0 0.9-0.9 1.5-2.2 1.5-1.1 0-1.9-0.4-2.2-1.2",
  peakWidth: 1.5,
  motion: "draw",
};
export const refundIcon: IconModel = {
  name: "refund",
  line: "M4.4 7.6A8.9 8.9 0 1 1 3.1 12M3.9 3.6v3.9h3",
  peak: "M14.6 10c-0.3-0.95-1.2-1.5-2.4-1.5-1.4 0-2.4 0.7-2.4 1.75 0 2.55 4.8 1.15 4.8 3.6 0 1.05-1 1.75-2.4 1.75-1.2 0-2.1-0.55-2.4-1.5",
  peakWidth: 1.6,
  motion: "draw",
};
export const subscriptionIcon: IconModel = {
  name: "subscription",
  line: "M3.6 9.5a8.75 8.75 0 0 1 15.6-2.4M19.75 3.9v3.2h-3.1M20.4 14.5a8.75 8.75 0 0 1-15.6 2.4M4.25 20.1v-3.2h3.1",
  peak: "M14.4 10c-0.3-0.95-1.2-1.5-2.4-1.5-1.4 0-2.4 0.7-2.4 1.75 0 2.55 4.8 1.15 4.8 3.6 0 1.05-1 1.75-2.4 1.75-1.2 0-2.1-0.55-2.4-1.5",
  peakWidth: 1.6,
  motion: "draw",
};
export const locationIcon: IconModel = {
  name: "location",
  body: [
    "M12 2.9a7.75 7.75 0 0 1 7.75 7.75c0 4.3-3.6 7.9-6.2 10a2.5 2.5 0 0 1-3.1 0c-2.6-2.1-6.2-5.7-6.2-10A7.75 7.75 0 0 1 12 2.9z",
  ],
  spots: ["M9.1 10.5a2.9 2.9 0 1 0 5.8 0 2.9 2.9 0 1 0-5.8 0z"],
  motion: "pop",
  origin: [12, 10.5],
};
export const mapIcon: IconModel = {
  name: "map",
  body: [
    "M3 7.4a2 2 0 0 1 1.25-1.85l3.6-1.45a2 2 0 0 1 1.45 0l5.4 2.1a2 2 0 0 0 1.45 0l2.9-1.15A1.45 1.45 0 0 1 21 6.4v10.2a2 2 0 0 1-1.25 1.85l-3.6 1.45a2 2 0 0 1-1.45 0l-5.4-2.1a2 2 0 0 0-1.45 0l-2.9 1.15A1.45 1.45 0 0 1 3 17.6z",
  ],
  detail: "M8.6 4v13.7",
  peak: "M15.25 10.2v5",
  motion: "draw",
};
export const compassIcon: IconModel = {
  name: "compass",
  body: ["M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z"],
  spots: [
    "M15.25 7.83A0.7 0.7 0 0 1 16.17 8.75L14.01 13.65A0.7 0.7 0 0 1 13.65 14.01L8.75 16.17A0.7 0.7 0 0 1 7.83 15.25L9.99 10.35A0.7 0.7 0 0 1 10.35 9.99z",
  ],
  motion: "swing",
  origin: [12, 12],
};
export const navigationIcon: IconModel = {
  name: "navigation",
  spots: [
    "M10.63 4.68A1.5 1.5 0 0 1 13.37 4.68L19.2 17.79A1.5 1.5 0 0 1 17.2 19.77L12.62 17.68A1.5 1.5 0 0 0 11.38 17.68L6.8 19.77A1.5 1.5 0 0 1 4.8 17.79z",
  ],
  motion: "rise",
};
export const globeIcon: IconModel = {
  name: "globe",
  body: ["M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z"],
  peak: "M12 2.75c2.4 2.4 3.75 5.6 3.75 9.25S14.4 18.85 12 21.25C9.6 18.85 8.25 15.65 8.25 12S9.6 5.15 12 2.75zM2.75 12h18.5",
  peakWidth: 1.6,
  motion: "wave",
  origin: [12, 12],
};
export const buildingIcon: IconModel = {
  name: "building",
  body: [
    "M6.55 2.75h5.4a2.8 2.8 0 0 1 2.8 2.8v12.9a2.8 2.8 0 0 1-2.8 2.8h-5.4a2.8 2.8 0 0 1-2.8-2.8v-12.9a2.8 2.8 0 0 1 2.8-2.8z",
    "M14.75 9.25h2.75a2.75 2.75 0 0 1 2.75 2.75v6.5a2.75 2.75 0 0 1-2.75 2.75h-2.75z",
  ],
  detail: "M7.5 7h3.5M7.5 11h3.5",
  peak: "M9.25 16.75v4.5",
  motion: "draw",
};
export const businessIcon: IconModel = {
  name: "business",
  body: [
    "M6.5 7h11a3.75 3.75 0 0 1 3.75 3.75v5.75a3.75 3.75 0 0 1-3.75 3.75h-11a3.75 3.75 0 0 1-3.75-3.75v-5.75a3.75 3.75 0 0 1 3.75-3.75z",
  ],
  line: "M8.25 7V6a2.25 2.25 0 0 1 2.25-2.25h3A2.25 2.25 0 0 1 15.75 6v1",
  peak: "M6.75 13h10.5",
  motion: "draw",
};
export const educationIcon: IconModel = {
  name: "education",
  body: [
    "M11.05 4.25a2.1 2.1 0 0 1 1.9 0l8 4.05a1 1 0 0 1 0 1.8l-8 4.05a2.1 2.1 0 0 1-1.9 0l-8-4.05a1 1 0 0 1 0-1.8z",
  ],
  line: "M6.5 12.1v4.3c0 1.7 2.5 3.1 5.5 3.1s5.5-1.4 5.5-3.1v-4.3",
  peak: "M21 13.6v4",
  motion: "swing",
  origin: [21, 13.6],
};
export const sunIcon: IconModel = {
  name: "sun",
  line: "M12 2.5v1.25M12 20.25v1.25M2.5 12h1.25M20.25 12h1.25M5.3 5.3l0.85 0.85M17.85 17.85l0.85 0.85M5.3 18.7l0.85-0.85M17.85 6.15l0.85-0.85",
  spots: ["M7.8 12a4.2 4.2 0 1 0 8.4 0 4.2 4.2 0 1 0-8.4 0z"],
  motion: "pop",
  origin: [12, 12],
};
export const moonIcon: IconModel = {
  name: "moon",
  body: [
    "M10.4 3.6a0.9 0.9 0 0 1 1 1.3 6.9 6.9 0 0 0 8.7 9.7 0.9 0.9 0 0 1 1.1 1.15A8.9 8.9 0 1 1 10.4 3.6z",
  ],
  peak: "M17.5 3.5v4.5M15.25 5.75h4.5",
  motion: "pop",
  origin: [17.5, 5.75],
};
export const weatherIcon: IconModel = {
  name: "weather",
  body: ["M6.7 20.75a3.6 3.6 0 0 1-0.4-7.2 4.6 4.6 0 0 1 8.9 0.85 3.2 3.2 0 0 1 0.4 6.35z"],
  peak: "M12.55 7.6a3.1 3.1 0 1 1 5.85 2M15.5 2.7v0.2M21.2 8.1h0.2M19.45 4.25l0.15-0.15M11.55 4.25l-0.15-0.15",
  peakWidth: 1.5,
  motion: "rise",
};
export const healthIcon: IconModel = {
  name: "health",
  body: [
    "M12 20.7a2 2 0 0 1-1.1-0.33C6.2 17.3 2.75 13.7 2.75 9.2A5.15 5.15 0 0 1 12 6.15a5.15 5.15 0 0 1 9.25 3.05c0 4.5-3.45 8.1-8.15 11.17a2 2 0 0 1-1.1 0.33z",
  ],
  peak: "M6.9 12.1h2l1.7-3 2.5 5.3 1.6-2.3h2.4",
  motion: "draw",
};
