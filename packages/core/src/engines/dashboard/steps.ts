const steps = {
  move: [
    ["dashboardGrid.moveUp", 0, -1],
    ["dashboardGrid.moveDown", 0, 1],
    ["dashboardGrid.moveLeft", -1, 0],
    ["dashboardGrid.moveRight", 1, 0],
  ],
  size: [
    ["dashboardGrid.wider", 1, 0],
    ["dashboardGrid.narrower", -1, 0],
    ["dashboardGrid.taller", 0, 1],
    ["dashboardGrid.shorter", 0, -1],
  ],
} as const;

export const tileSteps = (type: keyof typeof steps, isStacked: boolean) =>
  steps[type].filter(([, across]) => across === 0 || !isStacked);
