"use client";

import { culmenCatalogId } from "@culmen/core/adapters/a2ui-catalog";
import { a2uiBasicFunctions } from "@culmen/core/adapters/a2ui-functions";
import type { ComponentType } from "react";
import { loadA2uiRenderer } from "../a2ui-surface/load-renderer.tsx";
import type { A2uiCatalog, A2uiCatalogs, A2uiRenderer } from "../a2ui-surface/types.ts";
import { culmenComponents } from "./components.ts";
import { createA2uiRenderer } from "./create-renderer.tsx";

const components = Object.fromEntries(
  Object.entries(culmenComponents).map(([name, { load }]): [string, A2uiRenderer] => [
    name,
    loadA2uiRenderer(async () => {
      const [spec, module] = await load();
      return createA2uiRenderer(
        spec.default,
        (module as Record<string, ComponentType<Record<string, unknown>>>)[name]!,
      );
    }),
  ]),
);

export const culmenCatalog: A2uiCatalog = {
  functions: a2uiBasicFunctions,
  slots: Object.fromEntries(
    Object.entries(culmenComponents).map(([name, { slots = [] }]) => [name, slots]),
  ),
  components,
};

export const culmenCatalogs: A2uiCatalogs = { [culmenCatalogId]: culmenCatalog };
