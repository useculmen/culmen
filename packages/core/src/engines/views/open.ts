import { culmenCatalogId } from "../../adapters/a2ui-catalog.ts";
import { a2uiVersion, readA2uiMessage, type A2uiComponent } from "../../adapters/a2ui-messages.ts";
import type { A2uiSurface } from "../../adapters/a2ui.ts";
import { isRecord, own, writeA2uiData } from "../../adapters/a2ui-values.ts";
import { addressFinder } from "./address.ts";
import {
  viewFormat,
  type SavedView,
  type ViewCatalog,
  type ViewData,
  type ViewVersion,
} from "./contract.ts";
import { newestVersion } from "./edit.ts";
import { catalogSteps, levelAfter, upgradeComponent, type CatalogStep } from "./level.ts";
import { meets, pathsIn, sourcesIn } from "./parts.ts";

export type OpenedView = { readonly view: SavedView } | { readonly problem: string };

const isText = (value: unknown): value is string => typeof value === "string";

const isUsable = (id: string, component: unknown): component is A2uiComponent =>
  isRecord(component) &&
  component["id"] === id &&
  "message" in
    readA2uiMessage({
      version: a2uiVersion,
      updateComponents: { surfaceId: "view", components: [component] },
    });

const openVersion = (
  saved: unknown,
  level: number,
  steps: readonly CatalogStep[],
): ViewVersion | undefined => {
  if (!isRecord(saved) || !isRecord(saved["components"])) return undefined;
  const { version, prompt, at, catalogId, sources, components } = saved;
  if (!Number.isInteger(version) || ![prompt, at, catalogId].every(isText)) return undefined;
  if (!Array.isArray(sources) || !sources.every(isText)) return undefined;
  const upgraded = Object.entries(components).map(([id, component]) => {
    if (!isUsable(id, component)) return [id, { id, component: "" }] as const;
    const isCulmen = (component["@catalogId"] ?? catalogId) === culmenCatalogId;
    return [id, isCulmen ? upgradeComponent(component, level, steps) : component] as const;
  });
  return { ...(saved as unknown as ViewVersion), components: Object.fromEntries(upgraded) };
};

export const openView = (
  saved: unknown,
  { steps = catalogSteps }: { readonly steps?: readonly CatalogStep[] } = {},
): OpenedView => {
  if (!isRecord(saved) || saved["format"] !== viewFormat)
    return { problem: "This is not a saved view." };
  const { level, id, title, values, versions } = saved;
  const newest = levelAfter(steps);
  if (typeof level !== "number" || !isText(id) || !isText(title) || !isRecord(values))
    return { problem: "The saved view is damaged." };
  if (level > newest)
    return { problem: "This view was saved by a newer version of the app. Update to open it." };
  const [first, ...others] = (Array.isArray(versions) ? versions : [])
    .map((version) => openVersion(version, level, steps))
    .filter((version) => version !== undefined);
  if (!first) return { problem: "The saved view is damaged." };
  return {
    view: { ...(saved as unknown as SavedView), level: newest, versions: [first, ...others] },
  };
};

export interface MissingPart {
  readonly id: string;
  readonly message: string;
}

export interface DrawnView {
  readonly surface: A2uiSurface;
  readonly missing: readonly MissingPart[];
  readonly waiting: boolean;
}

export interface ViewDrawOptions {
  readonly catalogs: Readonly<Record<string, ViewCatalog>>;
  readonly data: ViewData;
  readonly version?: number | undefined;
  readonly missingText?: string;
}

export const drawView = (
  view: SavedView,
  {
    catalogs,
    data,
    version,
    missingText = "This part of the view cannot be shown any more.",
  }: ViewDrawOptions,
): DrawnView => {
  const shown = view.versions.find((entry) => entry.version === version) ?? newestVersion(view);
  const sources = [
    ...new Set([...shown.sources, ...sourcesIn(shown.components, Object.keys(data))]),
  ];
  const buildsAddress = addressFinder(view.values, sources);
  const missing: MissingPart[] = [];
  let waiting = false;

  const problemOf = (component: A2uiComponent, lost: readonly string[]) => {
    const catalog = own(catalogs, String(component["@catalogId"] ?? shown.catalogId));
    if (component.component === "") return "The part was damaged when it was saved.";
    if (!catalog || !Object.hasOwn(catalog.components, component.component))
      return `There is no component ${component.component}.`;
    if (lost.length > 0) return `The app has no data at ${lost.join(", ")}.`;
    return buildsAddress(component)
      ? "The part writes data into a web address, which could send it to someone else."
      : undefined;
  };

  const components = Object.values(shown.components).flatMap((component): A2uiComponent[] => {
    const paths = pathsIn(component);
    const used = sources.filter((source) => paths.some((path) => meets(path, source)));
    const { id } = component;
    const message = problemOf(
      component,
      used.filter((source) => !Object.hasOwn(data, source)),
    );
    if (message !== undefined) {
      missing.push({ id, message });
      return [{ id, component: "Markdown", "@catalogId": culmenCatalogId, children: missingText }];
    }
    if (used.every((source) => data[source] !== undefined)) return [component];
    waiting = true;
    return [];
  });

  return {
    surface: {
      id: view.id,
      catalogId: shown.catalogId,
      sendDataModel: false,
      data: sources.reduce(
        (all, source) => writeA2uiData(all, source, own(data, source) ?? null),
        view.values,
      ),
      components: Object.fromEntries(components.map((component) => [component.id, component])),
    },
    missing,
    waiting,
  };
};
