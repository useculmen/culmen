import { culmenCatalogId } from "../../adapters/a2ui-catalog.ts";
import { resolveA2uiPath, writeA2uiData, type A2uiValue } from "../../adapters/a2ui-values.ts";
import { viewFormat, type SavedView, type ViewComponents, type ViewVersion } from "./contract.ts";
import { catalogLevel } from "./level.ts";
import { meets, sourcesIn } from "./parts.ts";

export interface ViewDraft {
  readonly components: ViewComponents;
  readonly sources: readonly string[];
  readonly prompt: string;
  readonly catalogId?: string;
  readonly at?: Date;
}

const versionOf = (
  { components, sources, prompt, catalogId = culmenCatalogId, at = new Date() }: ViewDraft,
  version: number,
): ViewVersion => ({
  version,
  prompt,
  at: at.toISOString(),
  catalogId,
  sources: sourcesIn(components, sources),
  components,
});

export const createView = ({
  id = crypto.randomUUID(),
  title,
  values = {},
  ...draft
}: ViewDraft & {
  readonly title: string;
  readonly id?: string;
  readonly values?: A2uiValue;
}): SavedView => ({
  format: viewFormat,
  level: catalogLevel,
  id,
  title,
  values,
  versions: [versionOf(draft, 1)],
});

export const newestVersion = ({ versions }: SavedView): ViewVersion => versions.at(-1)!;

export const changeView = (view: SavedView, draft: ViewDraft): SavedView => ({
  ...view,
  versions: [...view.versions, versionOf(draft, newestVersion(view).version + 1)],
});

export const restoreView = (view: SavedView, version: number, at = new Date()): SavedView => {
  const found = view.versions.find((entry) => entry.version === version);
  const newest = newestVersion(view);
  if (!found || found === newest) return view;
  const again = { ...found, version: newest.version + 1, at: at.toISOString() };
  return { ...view, versions: [...view.versions, again] };
};

export const setViewValue = (view: SavedView, path: string, value: A2uiValue): SavedView =>
  newestVersion(view).sources.some((source) => meets(resolveA2uiPath(path), source))
    ? view
    : { ...view, values: writeA2uiData(view.values, path, value) };

export const shareView = (view: SavedView, id: string = crypto.randomUUID()): SavedView => ({
  ...view,
  id,
  values: {},
  versions: [{ ...newestVersion(view), version: 1, prompt: "" }],
});
