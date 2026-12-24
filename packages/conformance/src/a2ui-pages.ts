import { existsSync, readdirSync } from "node:fs";
import type { ComponentSpec } from "@culmen/core";
import { isGenerative } from "@culmen/core/adapters/a2ui-catalog";
import { a2uiSlots } from "@culmen/core/adapters/a2ui-props";
import { a2uiSource, type A2uiSourceOptions } from "@culmen/core/adapters/a2ui-source";
import { a2uiPageMedia } from "./a2ui-page-media.ts";
import { a2uiFixtures, boundCulmenFixture, culmenFixture } from "./a2ui-fixtures.ts";

const folder = new URL("../../core/src/specs/", import.meta.url);

const hasComponents = (framework: string, code: string) =>
  [...code.matchAll(/"@culmen\/(?:solid|react)\/([a-z0-9-]+)"/g)].every(([, component]) =>
    existsSync(new URL(`../../${framework}/src/${component}/index.ts`, import.meta.url)),
  );

const specs = await Promise.all(
  readdirSync(folder).map(async (file) => {
    const module = (await import(new URL(file, folder).href)) as { default: ComponentSpec };
    return module.default;
  }),
);

export const a2uiPages = (framework: A2uiSourceOptions["framework"]) =>
  [
    ...a2uiFixtures,
    ...specs
      .filter(isGenerative)
      .flatMap((spec) => [
        culmenFixture(spec.name),
        boundCulmenFixture(spec.name, a2uiSlots(spec)),
      ]),
  ]
    .map((surface) => ({
      surface,
      ...a2uiSource(surface, { framework, specs, media: a2uiPageMedia }),
    }))
    .filter(({ code }) => hasComponents(framework, code));
