import { readdir } from "node:fs/promises";
import type { ComponentSpec, Tier } from "@culmen/core";

export interface Entry {
  id: string;
  spec: ComponentSpec;
}

export const tiers: Record<Tier, string> = {
  foundation: "Foundations",
  core: "Core components",
  application: "Application components",
  ai: "AI components",
  agentic: "Agentic components",
};

export const loadCatalog = async (): Promise<Entry[]> => {
  const sample = new URL(import.meta.resolve("@culmen/core/specs/button"));
  const extension = sample.pathname.endsWith(".ts") ? ".ts" : ".js";
  const ids = (await readdir(new URL(".", sample)))
    .flatMap((file) => /^(?<id>[a-z0-9-]+)\.(?:ts|js)$/.exec(file)?.groups?.["id"] ?? [])
    .toSorted();
  return Promise.all(
    ids.map(async (id) => {
      const module = (await import(new URL(`${id}${extension}`, sample).href)) as {
        default: ComponentSpec;
      };
      return { id, spec: module.default };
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
