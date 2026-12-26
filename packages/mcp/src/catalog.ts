import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import type { ComponentSpec } from "@culmen/core";
import { frameworks, loadApis, partsOf, type Api, type Framework, type Part } from "./api.ts";

export { frameworks, type Framework };

export interface Entry {
  id: string;
  spec: ComponentSpec;
  examples: { solid: string; react?: string };
  api: Partial<Record<Framework, readonly Part[]>>;
}

export const exampleFile = (id: string, framework: Framework) =>
  import.meta.url.endsWith(".ts")
    ? new URL(`../../${framework}/src/${id}/example.tsx`, import.meta.url)
    : new URL(`examples/${framework}/${id}.tsx`, import.meta.url);

const readExample = async (id: string, framework: Framework) =>
  (await readFile(exampleFile(id, framework), "utf8"))
    .replaceAll(
      / from "\.\.\/([a-z0-9-]+)\/[a-z0-9-]+\.tsx?";/g,
      ` from "@culmen/${framework}/$1";`,
    )
    .replaceAll(/ from "\.\/[a-z0-9-]+\.tsx?";/g, ` from "@culmen/${framework}/${id}";`)
    .trim();

export const inFramework = (catalog: readonly Entry[], framework: Framework) =>
  catalog.filter(({ examples }) => examples[framework] !== undefined);

export const loadCatalog = async (given?: Partial<Record<Framework, Api>>): Promise<Entry[]> => {
  const apis = given ?? (await loadApis());
  const sample = new URL(import.meta.resolve("@culmen/core/specs/button"));
  const extension = sample.pathname.endsWith(".ts") ? ".ts" : ".js";
  const ids = (await readdir(new URL(".", sample)))
    .flatMap((file) => /^(?<id>[a-z0-9-]+)\.(?:ts|js)$/.exec(file)?.groups?.["id"] ?? [])
    .toSorted();
  return Promise.all(
    ids.map(async (id) => {
      const [module, solid, react] = await Promise.all([
        import(new URL(`${id}${extension}`, sample).href) as Promise<{ default: ComponentSpec }>,
        readExample(id, "solid"),
        existsSync(exampleFile(id, "react")) ? readExample(id, "react") : undefined,
      ]);
      return {
        id,
        spec: module.default,
        examples: { solid, ...(react && { react }) },
        api: Object.fromEntries(
          Object.entries(apis).map(([framework, api]) => [framework, partsOf(api, id)]),
        ),
      };
    }),
  );
};

export const find = (catalog: readonly Entry[], name: string) => {
  const [component = ""] = name.split(".", 1);
  const key = component
    .trim()
    .toLowerCase()
    .replaceAll(/[\s_]+/g, "-");
  return catalog.find(
    (entry) => entry.id === key || entry.spec.name.toLowerCase() === key.replaceAll("-", ""),
  );
};
