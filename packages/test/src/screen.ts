import axe from "axe-core";
import { page } from "vitest/browser";

export interface ScreenOptions {
  scrollers?: string;
}

const sizes = [
  [1280, 800],
  [320, 640],
] as const;

const transitionsEnd = async () => {
  await new Promise(requestAnimationFrame);
  const transitions = document
    .getAnimations()
    .filter((animation) => animation instanceof CSSTransition);
  await Promise.all(transitions.map(({ finished }) => finished.catch(() => {})));
};

const isTreeItem = (target: unknown) =>
  document.querySelector(String(target))?.closest('[role="treeitem"]');

const problemsNow = async (scrollers: readonly string[]) => {
  const { violations } = await axe.run(document.body);
  const wide = [document.documentElement, ...document.querySelectorAll(scrollers.join())].filter(
    ({ scrollWidth, clientWidth }) => scrollWidth > clientWidth,
  );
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

export const screenProblems = async ({ scrollers }: ScreenOptions = {}): Promise<string[]> => {
  const roots = [
    document.documentElement,
    ...document.querySelectorAll<HTMLElement>("body.culmen, body .culmen"),
  ].map((root) => ({ root, before: root.dataset["mode"] }));
  const { innerWidth, innerHeight } = window;
  const found: string[] = [];
  for (const [width, height] of sizes) {
    await page.viewport(width, height);
    for (const mode of ["light", "dark"]) {
      for (const { root } of roots) root.dataset["mode"] = mode;
      await transitionsEnd();
      const problems = await problemsNow([
        ".culmen-conversation__viewport",
        ...(scrollers ? [scrollers] : []),
      ]);
      found.push(...problems.map((problem) => `${width} ${mode}: ${problem}`));
    }
  }
  for (const { root, before } of roots)
    if (before === undefined) delete root.dataset["mode"];
    else root.dataset["mode"] = before;
  await page.viewport(innerWidth, innerHeight);
  return found;
};
