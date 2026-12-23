import type { MessageGroup } from "../translate.ts";

export const dashboardGridMessages = {
  "dashboardGrid.hint":
    "Alt and an arrow key moves the tile. With Shift it makes the tile larger or smaller. Delete removes it.",
  "dashboardGrid.actions": "Change {tile}",
  "dashboardGrid.empty": "No tiles yet",
  "dashboardGrid.move": "Move",
  "dashboardGrid.moveUp": "Up",
  "dashboardGrid.moveDown": "Down",
  "dashboardGrid.moveLeft": "Left",
  "dashboardGrid.moveRight": "Right",
  "dashboardGrid.size": "Size",
  "dashboardGrid.wider": "Wider",
  "dashboardGrid.narrower": "Narrower",
  "dashboardGrid.taller": "Taller",
  "dashboardGrid.shorter": "Shorter",
  "dashboardGrid.remove": "Remove",
  "dashboardGrid.moved": "{label} is now in column {column}, row {row}.",
  "dashboardGrid.reordered": "{label} is now {position} of {total}.",
  "dashboardGrid.resized": "{label} is now {width} wide and {height} high.",
  "dashboardGrid.resizedHeight": "{label} is now {height} high.",
  "dashboardGrid.removed": "Removed {label}.",
  "dashboardGrid.unchanged": "{label} can't go further that way.",
} as const satisfies MessageGroup;
