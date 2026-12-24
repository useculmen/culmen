import type { composeStories } from "@storybook/react-vite";
import type { ComponentType } from "react";
import { afterEach, expect, test } from "vitest";
import { componentsDrawn, settle } from "./drawn.ts";
import { mountWith } from "./mount.tsx";

type Args = Record<string, unknown>;

interface Definition {
  component?: ComponentType<Args>;
  args?: Args;
  render?: unknown;
  parameters?: { ready?: string };
}

const shortList = 6;

let dispose: (() => void) | undefined;

afterEach(() => {
  dispose?.();
  document.body.replaceChildren();
});

export default (_path: string, module: Parameters<typeof composeStories>[0]) => {
  const { default: meta, ...stories } = module as unknown as Record<string, Definition>;
  const Component = meta!.component;
  const cases = Object.entries(stories).filter(([, story]) => !(story.render ?? meta!.render));
  if (!Component || cases.length === 0) return;
  test.each(cases)(
    "%s draws no long list again when only its parent draws",
    async (_name, story) => {
      const args = { ...meta!.args, ...story.args };
      const { dispose: remove, set } = mountWith(
        args,
        (given) => <Component {...given} />,
        document.body.appendChild(document.createElement("div")),
      );
      dispose = remove;
      const ready = story.parameters?.ready;
      if (ready)
        await expect.poll(() => document.querySelector(ready), { timeout: 10_000 }).not.toBeNull();
      await settle();
      await settle();
      const inside = await componentsDrawn(() => set(args));
      const lists = [...Map.groupBy(inside, (component) => component)]
        .filter(([, times]) => times.length > shortList)
        .map(([component, times]) => `${component} ${times.length} times`);
      expect(lists).toEqual([]);
    },
  );
};
