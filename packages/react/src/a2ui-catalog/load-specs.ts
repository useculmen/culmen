import type { A2uiSurface } from "@culmen/core/adapters/a2ui";
import { culmenComponents } from "./components.ts";

export const loadA2uiSpecs = async (surface: Pick<A2uiSurface, "components">) => {
  const names = new Set(Object.values(surface.components).map(({ component }) => component));
  const loaded = await Promise.all(
    Object.entries(culmenComponents)
      .filter(([name]) => names.has(name))
      .map(([, { load }]) => load()),
  );
  return loaded.map(([spec]) => spec.default);
};
