import { hydrate, type JSX } from "@solidjs/web";
import { flush } from "solid-js";
import { composeStories, setProjectAnnotations } from "storybook-solidjs-vite";
import { afterEach, expect, test, vi } from "vitest";
import { commands, page } from "vitest/browser";
import preview from "../../.storybook/preview.ts";

setProjectAnnotations(preview);

type StoryModule = Parameters<typeof composeStories>[0];

type Story = (() => JSX.Element) & {
  parameters: { screenshot?: { width: number; height: number } };
};

const changesAfterMount: Record<string, string> = {
  ".culmen-agent-presence": "frames controls, which it can only measure in the browser",
  canvas: "is set up by the 3D icon viewer, which needs the browser to draw",
  ".culmen-carousel": "marks the current slide from its measured scroll position",
  ".culmen-chart": "draws its plot at its measured size",
  ".culmen-markdown__formula, .culmen-markdown figure":
    "draws math and diagrams once the browser has loaded their library",
  ".culmen-mcp-app-frame__app": "loads the app once the page listens to it",
  ".culmen-time":
    "is drawn again in the language, time zone and clock of the browser once it has mounted",
  ".culmen-date-time-field[aria-busy]":
    "shows its value once the time zone of the browser is known",
  ".culmen-message-feed": "shows the turns that fit its measured height, scrolled to the end",
  ".culmen-code-field__sheet":
    "draws the colored code once a script keeps it the same as the text in the field",
  ".culmen-comment-layer__marks, .culmen-comment-layer__picks":
    "stand on parts of the app, which it can only measure in the browser",
  ".culmen-data-grid": "loads and shows the rows that fit its measured height",
  ".culmen-data-table:has([aria-busy]) > .culmen-data-table__status":
    "says that rows are loading after mount, because a live region announces only changes",
  ".culmen-file-viewer": "loads the part that draws its kind of file after mount",
  ".culmen-document-editor": "loads its editor after mount",
  ".culmen-form__submit":
    "turns on once the script of the form runs, because without an action it sends nothing",
  ".culmen-gantt__ticks, .culmen-gantt__chart":
    "shows the periods that fit the measured width of its container",
  ".culmen-navigation-menu": "moves the open panel into its viewport",
  ".culmen-pivot-table__fields": "offers to close every group once its rows have loaded",
  ".culmen-scroll-area": "shows a scrollbar only when its measured content overflows",
  ".culmen-sign-in__submit, .culmen-sign-in__change, .culmen-sign-in__resend, .culmen-sign-in__methods, .culmen-sign-in__provider":
    "are off until the page can keep a password out of the address, and offer the passkeys of the browser",
  ".culmen-undo-deadline":
    "says the time left once the clock and the time zone of the browser are known",
  ".culmen-table-of-contents": "marks the section at the measured place of the page",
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
  "an operator marks what a person decides once it runs": [
    "data-agent-confirm",
    "data-agent-hidden",
  ],
  "a form leaves its checks to the browser until its script runs": ["novalidate"],
  "a prompt takes a row of its own once its measured text wraps": ["data-multiline"],
  "a live region leaves its speech to the shared announcer": ["aria-live"],
  "a resize handle reports the size of its panel once the panels have mounted": [
    "aria-valuenow",
    "aria-valuemin",
    "aria-valuemax",
  ],
};

const isAnnouncer = (node: Node) =>
  node instanceof HTMLElement && node.dataset["culmenAnnouncer"] !== undefined;

const ignored = new Set(Object.values(clientOnly).flat());

const settlesOnNativeButton = (name: string, server: Element, client: Element) =>
  name === "aria-disabled" && server.hasAttribute("disabled") && client.hasAttribute("disabled");

const childNodes = (node: Node) =>
  [...node.childNodes].filter(
    (child) =>
      !(child.nodeType === Node.TEXT_NODE && child.nodeValue === "") &&
      !(child.nodeType === Node.COMMENT_NODE && child.nodeValue === "!$") &&
      !isAnnouncer(child),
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

export default (path: string, module: StoryModule) => {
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
};
