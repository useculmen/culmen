import { createComponent, render, type JSX } from "@solidjs/web";
import { createMemo, createSignal, flush, merge, type Component } from "solid-js";
import { composeStories } from "storybook-solidjs-vite";
import { afterEach, beforeAll, describe, expect, test } from "vitest";
import { ActivityLog } from "./activity-log/activity-log.tsx";
import { ErrorSummary } from "./error-summary/error-summary.tsx";

type Args = Record<string, unknown>;
type Render = (args: Args, context: { args: Args }) => JSX.Element;
type Decorator = (Story: () => JSX.Element, context: { args: Args }) => JSX.Element;

interface Definition {
  component?: Component<Args>;
  args?: Args;
  render?: Render;
  decorators?: Decorator | Decorator[];
}

type StoryModule = Parameters<typeof composeStories>[0];

const modules = import.meta.glob<StoryModule>("./**/*.stories.tsx", { eager: true });

const replaceable =
  ".culmen-a2ui-surface__pending, .culmen-data-table .culmen-badge, .culmen-tree__text *";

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

const cases = Object.entries(modules).flatMap(([path, module]) =>
  Object.keys(composeStories(module)).flatMap((name) => {
    const { default: meta, [name]: story = {} } = module as Record<string, Definition> & {
      default: Definition;
    };
    const args = { ...meta.args, ...story.args };
    const draw = story.render ?? meta.render;
    if (!Object.values(args).some(holdsData)) return [];
    const component = path.split("/")[1]!;
    return [
      {
        name: `${component} ${name}`,
        args,
        decorators: [story.decorators ?? [], meta.decorators ?? []].flat(),
        draw: (props: Args) =>
          draw ? draw(props, { args: props }) : createComponent(meta.component!, props),
      },
    ];
  }),
);

let dispose: (() => void) | undefined;

describe("given equal data again", () => {
  beforeAll(() => document.body.classList.add("culmen"));

  afterEach(() => {
    dispose?.();
    document.body.replaceChildren();
  });

  test.each(cases)("$name keeps its elements", async ({ args, decorators, draw }) => {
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

describe("a live region whose first item leaves as another joins", () => {
  afterEach(() => {
    dispose?.();
    document.body.replaceChildren();
  });

  const items = Array.from({ length: 6 }, (_, index) => ({
    title: `Entry ${index}`,
    message: `Entry ${index}`,
  }));
  const lists: [string, Component<{ items: typeof items }>][] = [
    ["ActivityLog", (props) => <ActivityLog entries={props.items} />],
    ["ErrorSummary", (props) => <ErrorSummary errors={props.items} autoFocus={false} />],
  ];

  test.each(
    lists.flatMap(([name, List]) => [
      { name, List, data: "the same objects", next: items.slice(1) },
      { name, List, data: "equal copies", next: structuredClone(items.slice(1)) },
    ]),
  )("$name changes only those two rows, given $data", ({ List, next }) => {
    const [given, setGiven] = createSignal(items.slice(0, 5));
    dispose = render(() => <List items={given()} />, document.body);
    flush();
    const observer = new MutationObserver(() => {});
    observer.observe(document.body, {
      attributes: true,
      characterData: true,
      childList: true,
      subtree: true,
    });
    setGiven(next);
    flush();
    const changes = observer.takeRecords();
    observer.disconnect();
    const text = (nodes: "addedNodes" | "removedNodes") =>
      changes.flatMap((change) => [...change[nodes]].map((node) => node.textContent));
    expect(changes.every((change) => change.type === "childList")).toBe(true);
    expect(text("removedNodes")).toEqual(["Entry 0"]);
    expect(text("addedNodes")).toEqual(["Entry 5"]);
  });
});
