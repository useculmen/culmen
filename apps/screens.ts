import axe from "axe-core";
import { page } from "vitest/browser";

const transitionsEnd = async () => {
  await new Promise(requestAnimationFrame);
  const transitions = document
    .getAnimations()
    .filter((animation) => animation instanceof CSSTransition);
  await Promise.all(transitions.map(({ finished }) => finished.catch(() => {})));
};

const isTreeItem = (target: unknown) =>
  document.querySelector(String(target))?.closest('[role="treeitem"]');

const problems = async () => {
  const { violations } = await axe.run(document.body);
  const wide = [
    document.documentElement,
    ...document.querySelectorAll(".scroll, .orders, .runs, .run, .culmen-conversation__viewport"),
  ].filter(({ scrollWidth, clientWidth }) => scrollWidth > clientWidth);
  return [
    ...violations.flatMap(({ id, nodes }) => {
      const targets = nodes
        .map(({ target }) => target)
        .filter((target) => id !== "label-content-name-mismatch" || !isTreeItem(target));
      return targets.length > 0 ? [`${id}: ${targets.join(", ")}`] : [];
    }),
    ...wide.map(({ className, localName }) => `${className || localName} scrolls sideways`),
  ];
};

export const screenProblems = async () => {
  const found: string[] = [];
  for (const [width, height] of [
    [1280, 800],
    [320, 640],
  ] as const) {
    await page.viewport(width, height);
    for (const mode of ["light", "dark"]) {
      document.documentElement.dataset.mode = mode;
      await transitionsEnd();
      for (const problem of await problems()) found.push(`${width} ${mode}: ${problem}`);
    }
  }
  delete document.documentElement.dataset.mode;
  await page.viewport(1280, 800);
  return found;
};
