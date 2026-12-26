import { createComponent, render, type JSX } from "@solidjs/web";
import { createMemo, createSignal, flush, merge, type Component } from "solid-js";
import { composeStories } from "storybook-solidjs-vite";
import { afterEach, beforeAll, describe, expect, test } from "vitest";

type Args = Record<string, unknown>;
type Render = (args: Args, context: { args: Args }) => JSX.Element;
type Decorator = (Story: () => JSX.Element, context: { args: Args }) => JSX.Element;

interface Definition {
  component?: Component<Args>;
  args?: Args;
  render?: Render;
  parameters?: { ready?: string };
  decorators?: Decorator | Decorator[];
}

type StoryModule = Parameters<typeof composeStories>[0];

const replaceable =
  ".culmen-a2ui-surface__pending, .culmen-data-table .culmen-badge, .culmen-tree__text *, .culmen-document-editor__field:not([contenteditable]), .culmen-document-editor__field:not([contenteditable]) *";

const isPlain = (value: unknown): value is Args =>
  typeof value === "object" && value !== null && Object.getPrototypeOf(value) === Object.prototype;

const holdsData = (value: unknown): boolean =>
  Array.isArray(value) ||
  (isPlain(value) && !Object.values(value).some((entry) => typeof entry === "function"));

const copy = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(copy);
  if (!isPlain(value)) return value;
  return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, copy(entry)]));
};

const copyData = (args: Args): Args =>
  Object.fromEntries(
    Object.entries(args).map(([key, value]) => [key, holdsData(value) ? copy(value) : value]),
  );

const settle = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

const casesOf = (module: StoryModule) =>
  Object.keys(composeStories(module)).flatMap((name) => {
    const { default: meta, [name]: story = {} } = module as Record<string, Definition> & {
      default: Definition;
    };
    const args = { ...meta.args, ...story.args };
    const draw = story.render ?? meta.render;
    if (!Object.values(args).some(holdsData)) return [];
    return [
      {
        name,
        args,
        ready: story.parameters?.ready,
        decorators: [story.decorators ?? [], meta.decorators ?? []].flat(),
        draw: (props: Args) =>
          draw ? draw(props, { args: props }) : createComponent(meta.component!, props),
      },
    ];
  });

let dispose: (() => void) | undefined;

export default (_path: string, module: StoryModule) => {
  const cases = casesOf(module);
  if (cases.length === 0) return;

  describe("given equal data again", () => {
    beforeAll(() => document.body.classList.add("culmen"));

    afterEach(() => {
      dispose?.();
      document.body.replaceChildren();
    });

    test.each(cases)("$name keeps its elements", async ({ args, decorators, draw, ready }) => {
      const [given, setGiven] = createSignal(args);
      const host = document.createElement("div");
      document.body.append(host);
      dispose = render(() => {
        const props: Args = merge(
          ...Object.keys(args).map((key) => {
            const value = createMemo(() => given()[key]);
            return {
              get [key]() {
                return value();
              },
            };
          }),
        );
        return decorators.reduce<() => JSX.Element>(
          (Story, decorate) => () => decorate(Story, { args }),
          () => draw(props),
        )();
      }, host);
      flush();
      if (ready) await expect.poll(() => host.querySelector(ready)).not.toBeNull();
      await settle();
      await settle();
      const before = [...host.querySelectorAll("*")].filter(
        (element) => !element.matches(replaceable),
      );
      setGiven(copyData(args));
      flush();
      await settle();
      const lost = before.filter((element) => !element.isConnected);
      expect(lost.map((element) => element.outerHTML.slice(0, 120))).toEqual([]);
    });
  });
};
