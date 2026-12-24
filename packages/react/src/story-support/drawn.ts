interface Fiber {
  tag: number;
  flags: number;
  type: unknown;
  child: Fiber | null;
  sibling: Fiber | null;
  alternate: Fiber | null;
}

type Named = { displayName?: string; name?: string; type?: Named; render?: Named };

const componentTags = new Set([0, 1, 11, 14, 15]);

const performedWork = 1;

const nameOf = ({ displayName, name, type, render }: Named): string =>
  displayName ?? name ?? (type && nameOf(type)) ?? (render && nameOf(render)) ?? "?";

interface Hook {
  drawn: string[] | undefined;
  onCommitFiberRoot: (renderer: number, root: { current: Fiber }) => void;
}

declare global {
  var __REACT_DEVTOOLS_GLOBAL_HOOK__: Hook;
}

const record = (fiber: Fiber, before: Fiber | null, drawn: string[]) => {
  if (fiber === before) return;
  if (componentTags.has(fiber.tag) && fiber.flags & performedWork)
    drawn.push(nameOf(fiber.type as Named));
  if (before && fiber.child === before.child) return;
  for (let child = fiber.child; child; child = child.sibling) record(child, child.alternate, drawn);
};

const ignore = () => {};

const hook = {
  drawn: undefined as string[] | undefined,
  renderers: new Map(),
  supportsFiber: true,
  inject: () => 1,
  onScheduleFiberRoot: ignore,
  onCommitFiberUnmount: ignore,
  onPostCommitFiberRoot: ignore,
  onCommitFiberRoot(_: number, { current }: { current: Fiber }) {
    if (hook.drawn) record(current, current.alternate, hook.drawn);
  },
};

globalThis.__REACT_DEVTOOLS_GLOBAL_HOOK__ ??= hook;

export const settle = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

export async function componentsDrawn(change: () => unknown): Promise<string[]> {
  const watched = globalThis.__REACT_DEVTOOLS_GLOBAL_HOOK__;
  const drawn: string[] = [];
  watched.drawn = drawn;
  await change();
  await settle();
  await settle();
  watched.drawn = undefined;
  return drawn;
}
