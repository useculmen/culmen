import type { A2uiComponent } from "../../adapters/a2ui-messages.ts";
import { isRecord, type A2uiFields } from "../../adapters/a2ui-values.ts";

export type CatalogStep = { readonly level: number; readonly component: string } & (
  | { readonly becomes: string }
  | { readonly prop: string; readonly becomes: string }
  | { readonly prop: string; readonly option: string; readonly becomes: string }
  | { readonly prop: string; readonly wasDefault: string | boolean }
);

export const catalogSteps: readonly CatalogStep[] = [
  { level: 2, component: "Alert", prop: "variant", becomes: "tone" },
  { level: 2, component: "Badge", prop: "variant", becomes: "tone" },
  { level: 2, component: "Sparkline", prop: "tone", option: "negative", becomes: "danger" },
  { level: 2, component: "Sparkline", prop: "tone", option: "positive", becomes: "success" },
  { level: 2, component: "Stat", prop: "tone", option: "negative", becomes: "danger" },
  { level: 2, component: "Stat", prop: "tone", option: "positive", becomes: "success" },
  { level: 2, component: "Text", prop: "tone", option: "default", becomes: "neutral" },
  { level: 2, component: "Stepper", prop: "current", becomes: "step" },
  {
    level: 2,
    component: "ArtifactPanel",
    prop: "items/*/versions/*/status",
    option: "ready",
    becomes: "done",
  },
  {
    level: 2,
    component: "ArtifactPanel",
    prop: "items/*/versions/*/status",
    option: "writing",
    becomes: "running",
  },
  {
    level: 2,
    component: "Attachments",
    prop: "attachments/*/status",
    option: "ready",
    becomes: "done",
  },
  {
    level: 2,
    component: "CodeField",
    prop: "completions/*/detail",
    becomes: "description",
  },
  {
    level: 2,
    component: "RequestInbox",
    prop: "items/*/detail",
    becomes: "description",
  },
  {
    level: 2,
    component: "Timeline",
    prop: "events/*/detail",
    becomes: "description",
  },
];

export const levelAfter = (steps: readonly CatalogStep[]) =>
  Math.max(1, ...steps.map(({ level }) => level));

export const catalogLevel = levelAfter(catalogSteps);

const editAt = (
  holder: unknown,
  [key, ...rest]: readonly string[],
  edit: (fields: A2uiFields, key: string) => A2uiFields,
): unknown => {
  if (key === "*")
    return Array.isArray(holder) ? holder.map((item) => editAt(item, rest, edit)) : holder;
  if (key === undefined || !isRecord(holder)) return holder;
  if (rest.length === 0) return edit(holder, key);
  return Object.hasOwn(holder, key)
    ? { ...holder, [key]: editAt(holder[key], rest, edit) }
    : holder;
};

const take = (component: A2uiComponent, step: CatalogStep): A2uiComponent => {
  if (component.component !== step.component) return component;
  if (!("prop" in step)) return { ...component, component: step.becomes };
  return editAt(component, step.prop.split("/"), (fields, key) => {
    if ("wasDefault" in step)
      return Object.hasOwn(fields, key) ? fields : { ...fields, [key]: step.wasDefault };
    if ("option" in step)
      return fields[key] === step.option ? { ...fields, [key]: step.becomes } : fields;
    return Object.fromEntries(
      Object.entries(fields).map(([name, value]) => [name === key ? step.becomes : name, value]),
    );
  }) as A2uiComponent;
};

export const upgradeComponent = (
  component: A2uiComponent,
  level: number,
  steps: readonly CatalogStep[],
): A2uiComponent => steps.filter((step) => step.level > level).reduce(take, component);
