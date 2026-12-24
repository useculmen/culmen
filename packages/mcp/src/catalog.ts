import { readdir, readFile } from "node:fs/promises";
import type { ComponentSpec } from "@culmen/core";

export interface Entry {
  id: string;
  spec: ComponentSpec;
  example: string;
}

export const exampleFile = (id: string) =>
  import.meta.url.endsWith(".ts")
    ? new URL(`../../solid/src/${id}/example.tsx`, import.meta.url)
    : new URL(`examples/${id}.tsx`, import.meta.url);

const withPackageImports = (id: string, source: string) =>
  source
    .replaceAll(/ from "\.\.\/([a-z0-9-]+)\/[a-z0-9-]+\.tsx";/g, ' from "@culmen/solid/$1";')
    .replaceAll(/ from "\.\/[a-z0-9-]+\.tsx";/g, ` from "@culmen/solid/${id}";`)
    .trim();

export const loadCatalog = async (): Promise<Entry[]> => {
  const sample = new URL(import.meta.resolve("@culmen/core/specs/button"));
  const extension = sample.pathname.endsWith(".ts") ? ".ts" : ".js";
  const ids = (await readdir(new URL(".", sample)))
    .flatMap((file) => /^(?<id>[a-z0-9-]+)\.(?:ts|js)$/.exec(file)?.groups?.["id"] ?? [])
    .toSorted();
  return Promise.all(
    ids.map(async (id) => {
      const [module, example] = await Promise.all([
        import(new URL(`${id}${extension}`, sample).href) as Promise<{ default: ComponentSpec }>,
        readFile(exampleFile(id), "utf8"),
      ]);
      return { id, spec: module.default, example: withPackageImports(id, example) };
    }),
  );
};

export const find = (catalog: readonly Entry[], name: string) => {
  const key = name
    .trim()
    .toLowerCase()
    .replaceAll(/[\s_]+/g, "-");
  return catalog.find(
    (entry) => entry.id === key || entry.spec.name.toLowerCase() === key.replaceAll("-", ""),
  );
};
