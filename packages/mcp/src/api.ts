import { readFile } from "node:fs/promises";
import { propText, type ComponentSpec } from "@culmen/core";

export const frameworks = ["solid", "react"] as const;

export type Framework = (typeof frameworks)[number];

export interface PartProp {
  name: string;
  type: string;
  required?: true;
  declared?: string;
  text?: string;
}

export interface Part {
  name: string;
  props: readonly PartProp[];
  attributes?: readonly string[];
}

export interface Api {
  attributes: readonly string[];
  components: Readonly<Record<string, readonly Part[]>>;
}

const readFramework = async (framework: Framework): Promise<Api> => {
  if (!import.meta.url.endsWith(".ts"))
    return JSON.parse(await readFile(new URL(`api/${framework}.json`, import.meta.url), "utf8"));
  const extractor = new URL("../scripts/api.ts", import.meta.url).href;
  const { readApi } = (await import(extractor)) as { readApi: (framework: Framework) => Api };
  return readApi(framework);
};

export const loadApis = async (): Promise<Record<Framework, Api>> => {
  const [solid, react] = await Promise.all([readFramework("solid"), readFramework("react")]);
  return { solid, react };
};

export const partsOf = ({ attributes, components }: Api, id: string): readonly Part[] =>
  (components[id] ?? []).map((part) =>
    part.attributes ? { ...part, attributes: [...attributes, ...part.attributes] } : part,
  );

export const isIconType = ({ type }: PartProp) => type.includes("IconSource");

const isInComponent = /^(?:solid|react|core)\/src\/(?:specs\/)?(?<id>[a-z0-9-]+)/;

export const declaringId = ({ declared }: PartProp) =>
  isInComponent.exec(declared ?? "")?.groups?.["id"];

export const describeProp = (
  prop: PartProp,
  user: ComponentSpec,
  owner: ComponentSpec | undefined,
): string | undefined =>
  prop.declared === undefined
    ? (prop.text ?? propText(user, prop.name))
    : ((owner && propText(owner, prop.name)) ?? propText(user, prop.name));
