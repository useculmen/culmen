import { hydrate, type JSX } from "@solidjs/web";
import { flush } from "solid-js";
import { composeStories, setProjectAnnotations } from "storybook-solidjs-vite";
import { afterEach, describe, expect, onTestFinished, test, vi } from "vitest";
import { commands, page } from "vitest/browser";
import preview from "../.storybook/preview.ts";

setProjectAnnotations(preview);

const modules = import.meta.glob<Parameters<typeof composeStories>[0]>("./**/*.stories.tsx", {
  eager: true,
});

type Story = (() => JSX.Element) & {
  parameters: { screenshot?: { width: number; height: number } };
};

const changesAfterMount: Record<string, string> = {
  ".culmen-agent-presence": "frames controls, which it can only measure in the browser",
  canvas: "is set up by the 3D icon viewer, which needs the browser to draw",
  ".culmen-carousel": "marks the current slide from its measured scroll position",
  ".culmen-chart": "draws its plot at its measured size",
  ".culmen-conversation-window":
    "shows the turns that fit its measured height, scrolled to the end",
  ".culmen-data-grid": "loads and shows the rows that fit its measured height",
  ".culmen-data-table:has([aria-busy]) > .culmen-data-table__status":
    "says that rows are loading after mount, because a live region announces only changes",
  ".culmen-gantt__ticks, .culmen-gantt__chart":
    "shows the periods that fit the measured width of its container",
  ".culmen-navigation-menu": "moves the open panel into its viewport",
  ".culmen-pivot-table__fields": "offers to close every group once its rows have loaded",
  ".culmen-scroll-area": "shows a scrollbar only when its measured content overflows",
  ".culmen-toast-region": "holds the toasts that a story adds after mount",
  ".culmen-virtual-list": "shows the rows that fit its measured height",
};

const changing = Object.keys(changesAfterMount).join(", ");

const clientOnly: Record<string, readonly string[]> = {
  "a popup places itself in the top layer": ["popover", "data-side", "data-align"],
  "a popup marks its entry transition": ["data-starting-style"],
  "parts name each other once all of them have mounted": [
    "id",
    "aria-controls",
    "aria-describedby",
    "aria-labelledby",
    "aria-label",
    "aria-activedescendant",
  ],
  "focus and pointer state live in the browser": [
    "tabindex",
    "aria-selected",
    "data-highlighted",
    "data-modality",
    "data-index",
  ],
  "an app loads once the page listens to it": ["srcdoc"],
  "a resize handle reports the size of its panel once the panels have mounted": [
    "aria-valuenow",
    "aria-valuemin",
    "aria-valuemax",
  ],
};

const ignored = new Set(Object.values(clientOnly).flat());

const settlesOnNativeButton = (name: string, server: Element, client: Element) =>
  name === "aria-disabled" && server.hasAttribute("disabled") && client.hasAttribute("disabled");

const childNodes = (node: Node) =>
  [...node.childNodes].filter(
    (child) =>
      !(child.nodeType === Node.TEXT_NODE && child.nodeValue === "") &&
      !(child.nodeType === Node.COMMENT_NODE && child.nodeValue === "!$"),
  );

const styleOf = (element: Element) => (element as HTMLElement).style;

const differences = (server: Node, client: Node, at: string): string[] => {
  if (server.nodeName !== client.nodeName)
    return [`${at}: ${server.nodeName} became ${client.nodeName}`];
  if (!(server instanceof Element && client instanceof Element))
    return server.nodeValue === client.nodeValue
      ? []
      : [`${at}: ${JSON.stringify(server.nodeValue)} became ${JSON.stringify(client.nodeValue)}`];
  if (server.matches(changing)) return [];
  const here = `${at} > ${server.localName}`;
  const attributes = [...new Set([...server.getAttributeNames(), ...client.getAttributeNames()])]
    .filter((name) => name !== "style" && !ignored.has(name))
    .filter((name) => server.getAttribute(name) !== client.getAttribute(name))
    .filter((name) => !settlesOnNativeButton(name, server, client))
    .map(
      (name) =>
        `${here}: ${name}="${server.getAttribute(name)}" became "${client.getAttribute(name)}"`,
    );
  const styles = [...styleOf(server)]
    .filter(
      (property) =>
        styleOf(server).getPropertyValue(property) !== styleOf(client).getPropertyValue(property),
    )
    .map((property) => `${here}: style ${property} changed`);
  const before = childNodes(server);
  const after = childNodes(client);
  return [
    ...attributes,
    ...styles,
    ...(before.length === after.length
      ? before.flatMap((child, index) => differences(child, after[index]!, here))
      : [`${here}: ${before.length} child nodes became ${after.length}`]),
  ];
};

let dispose: (() => void) | undefined;

afterEach(() => {
  dispose?.();
  dispose = undefined;
  document.body.replaceChildren();
  Reflect.deleteProperty(globalThis, "_$HY");
  vi.restoreAllMocks();
});

describe.each(Object.entries(modules))("%s", (path, module) => {
  test.each(Object.entries(composeStories(module)) as unknown as [string, Story][])(
    "%s hydrates its server render",
    async (name, Story) => {
      const { width, height } = Story.parameters.screenshot ?? { width: 416, height: 896 };
      await page.viewport(width, height);
      const { script, html } = await commands.renderStoryOnServer(path, name);
      document.body.append(document.createRange().createContextualFragment(script));
      const server = document.createElement("div");
      server.innerHTML = html;
      const host = server.cloneNode(true) as HTMLElement;
      document.body.append(host);
      const reports = [vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
      dispose = hydrate(() => Story(), host);
      flush();
      const hydrated = host.cloneNode(true);
      await new Promise((resolve) => setTimeout(resolve));
      expect(reports.flatMap((spy) => spy.mock.calls.map(String))).toEqual([]);
      expect(differences(server, hydrated, name)).toEqual([]);
    },
  );
});

test("a stored setting applies once a server render has hydrated", async () => {
  const path = "./blocks/tracker.stories.tsx";
  const Story = composeStories(modules[path]!) as Record<string, () => JSX.Element>;
  const { script, html } = await commands.renderStoryOnServer(path, "TrackerList");
  document.body.append(document.createRange().createContextualFragment(script));
  const host = document.createElement("div");
  host.innerHTML = html;
  document.body.append(host);
  localStorage.setItem("tracker-example", "collapsed=1");
  onTestFinished(() => localStorage.removeItem("tracker-example"));
  const state = () => host.querySelector(".culmen-sidebar")!.getAttribute("data-state");
  expect(state()).toBe("expanded");
  dispose = hydrate(() => Story.TrackerList!(), host);
  flush();
  await expect.poll(state).toBe("collapsed");
});

test.each<[string, string, (host: HTMLElement) => void, boolean]>([
  [
    "./checkbox-group/checkbox-group.stories.tsx",
    "Invalid",
    (host) => host.querySelectorAll("input")[1]!.click(),
    true,
  ],
  [
    "./text-area/text-area.stories.tsx",
    "CharacterLimit",
    (host) => {
      host.querySelector("textarea")!.value = "a".repeat(90);
    },
    false,
  ],
])("%s %s counts what the person entered before it hydrated", async (path, name, enter, valid) => {
  const Story = composeStories(modules[path]!) as Record<string, () => JSX.Element>;
  const { script, html } = await commands.renderStoryOnServer(path, name);
  document.body.append(document.createRange().createContextualFragment(script));
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  enter(host);
  dispose = hydrate(() => Story[name]!(), host);
  flush();
  const control = host.querySelector<HTMLInputElement>("input, textarea")!;
  await expect.poll(() => control.checkValidity()).toBe(valid);
});
