import { culmenCatalogId } from "@culmen/core/adapters/a2ui-catalog";
import type { A2uiSurface } from "@culmen/core/adapters/a2ui";
import type { A2uiRendererMessage } from "@culmen/core/adapters/a2ui-messages";
import {
  createView,
  drawView,
  viewComponents,
  viewMarkdown,
  type ViewCatalog,
} from "@culmen/core/engines/views";
import { afterEach, describe, expect, test } from "vitest";
import { utils } from "vitest/browser";
import { a2uiFixtures, culmenSamples } from "./a2ui-fixtures.ts";
import { a2uiPageMedia } from "./a2ui-page-media.ts";

export interface SavedViewContract {
  surface: A2uiSurface;
  streaming: boolean;
  media: readonly string[];
  onMessage: (message: A2uiRendererMessage) => void;
}

export type Render = (props: SavedViewContract, container: HTMLElement) => () => void;

const noticedIn = (element: Element) =>
  utils.aria.renderAriaTree(utils.aria.generateAriaTree(element));

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const settled = async (container: Element) => {
  let text = noticedIn(container);
  await expect
    .poll(
      async () => {
        const before = text;
        await pause(100);
        text = noticedIn(container);
        return text === before && !container.querySelector(".culmen-a2ui-surface__pending");
      },
      { timeout: 5000 },
    )
    .toBe(true);
  return text;
};

export function describeSavedViews(render: Render, catalog: ViewCatalog) {
  const disposers: (() => void)[] = [];
  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
  });

  const draw = (surface: A2uiSurface, streaming = false) => {
    const container = document.body.appendChild(document.createElement("div"));
    const sent: A2uiRendererMessage[] = [];
    const onMessage = (message: A2uiRendererMessage) => sent.push(message);
    disposers.push(render({ surface, streaming, media: a2uiPageMedia, onMessage }, container));
    return { container, sent };
  };

  describe("Saved views", () => {
    test("show and send what they did when they were saved", async () => {
      const drawn = a2uiFixtures.map((surface) => ({ surface, ...draw(surface) }));
      const pages: string[] = [];
      for (const { surface, container, sent } of drawn) {
        const noticed = await settled(container);
        for (const button of container.querySelectorAll<HTMLElement>(".culmen-button"))
          button.click();
        const actions = sent.flatMap((message) => {
          if (!("action" in message)) return [];
          const { name, context } = message.action;
          return [`sends ${name} ${JSON.stringify(context)}`];
        });
        pages.push([`# ${surface.id}`, noticed, ...actions].join("\n"));
      }
      await expect(`${pages.join("\n\n")}\n`).toMatchFileSnapshot(
        "../../../conformance/src/saved-views-level-1.txt",
      );
    });

    test("can be written out for the agent and read back, with every component", () => {
      const samples = Object.entries(culmenSamples).filter(([name]) =>
        Object.hasOwn(catalog.components, name),
      );
      expect(samples.length).toBeGreaterThan(50);
      for (const [name, sample] of samples) {
        const written = viewMarkdown(
          {
            root: { id: "root", component: "Stack", gap: "4", children: ["it"] },
            it: { ...sample, id: "it", component: name },
            seat: { id: "seat", component: "Markdown", children: 'A "seat" by the \\ window' },
          },
          catalog,
        );
        const read = viewComponents(written!, catalog);
        expect(Object.values(read)[0]).toMatchObject({ component: name });
        expect(viewComponents(viewMarkdown(read, catalog)!, catalog)).toEqual(read);
      }
    });

    test("say what is gone, wait for what is on its way and show the rest", async () => {
      const response = `<Heading level={2}>Runs</Heading>

<Stat label="Total" value={{"@path": "/total"}} />

<Stat label="Failed" value={{"@path": "/failed"}} />

<Table caption="Newest" columns={[{"key": "id", "header": "Run"}]} rows={{"@path": "/newest"}} />`;
      const view = createView({
        title: "Runs",
        prompt: "Show my runs",
        sources: ["/total", "/failed", "/newest"],
        components: viewComponents(response, catalog),
      });
      const catalogs = { [culmenCatalogId]: catalog };
      const data = { "/total": 12, "/newest": undefined };
      const { surface, waiting, missing } = drawView(view, { catalogs, data });
      const { container } = draw(surface, waiting);
      await expect.poll(() => container.textContent).toContain("12");
      await expect
        .poll(() => container.textContent)
        .toContain("This part of the view cannot be shown any more.");
      expect(container.textContent).toContain("Runs");
      expect(container.querySelectorAll(".culmen-a2ui-surface__pending")).toHaveLength(1);
      expect(missing.map(({ message }) => message)).toEqual(["The app has no data at /failed."]);
    });
  });
}
