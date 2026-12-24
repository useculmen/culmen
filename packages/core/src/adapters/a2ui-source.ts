import type { ComponentSpec } from "../spec.ts";
import { basicParts } from "../a2ui-source/basic-parts.ts";
import { camelCase, indent, pascalCase, print, printBlock } from "../a2ui-source/code.ts";
import { culmenPart } from "../a2ui-source/culmen-part.ts";
import { createSample } from "../a2ui-source/data.ts";
import { createWriter, frameworks, type A2uiFramework } from "../a2ui-source/writer.ts";
import { culmenCatalogId } from "./a2ui-catalog.ts";
import { a2uiSlots } from "./a2ui-props.ts";
import {
  a2uiBasicCatalogId,
  a2uiBasicLogics,
  resolveA2uiSurface,
  type A2uiCatalogLogics,
  type A2uiMediaPolicy,
  type A2uiNode,
  type A2uiSurface,
  type A2uiValue,
} from "./a2ui.ts";
import { own } from "./a2ui-values.ts";

export interface A2uiSourceOptions {
  readonly framework: A2uiFramework;
  readonly specs?: readonly ComponentSpec[];
  readonly name?: string;
  readonly media?: A2uiMediaPolicy;
}

export interface A2uiSource {
  readonly name: string;
  readonly code: string;
  readonly notes: readonly string[];
}

export const a2uiLogics = (specs: readonly ComponentSpec[]): A2uiCatalogLogics => ({
  ...a2uiBasicLogics,
  [culmenCatalogId]: {
    functions: a2uiBasicLogics[a2uiBasicCatalogId]!.functions,
    slots: Object.fromEntries(specs.map((spec) => [spec.name, a2uiSlots(spec)])),
  },
});

export const a2uiSource = (
  surface: A2uiSurface,
  { framework, specs = [], name, media }: A2uiSourceOptions,
): A2uiSource => {
  const target = frameworks[framework];
  let pageName = (pascalCase(name ?? "") || `${pascalCase(surface.id)}Page`).replace(
    /^(?=\d)/,
    "Surface",
  );
  const logics = a2uiLogics(specs);
  const sample = createSample(surface.data);

  const collect = () => {
    const view = resolveA2uiSurface({ ...surface, data: sample.data as A2uiValue }, logics);
    const nodes = new Map<string, A2uiNode>();
    const add = (node: A2uiNode | null): void => {
      if (!node) return;
      nodes.set(`${node.id}@${node.scope}`, node);
      add(node.child);
      node.children.forEach(add);
      Object.values(node.slots).flat().forEach(add);
    };
    add(view.root);
    return nodes;
  };

  const write = (withContext: ReadonlySet<string>) => {
    const dataName = camelCase(`${pageName}Data`);
    const writer = createWriter(
      {
        surface,
        sample,
        nodes: collect(),
        target,
        media,
        framework,
        pageName,
        dataName,
        withContext,
      },
      (catalogId, component) => {
        if (catalogId === a2uiBasicCatalogId) return own(basicParts(writer), component);
        if (catalogId !== culmenCatalogId) return undefined;
        const spec = specs.find((entry) => entry.name === component);
        return spec && culmenPart(writer, spec);
      },
    );
    return writer.finish();
  };
  const first = write(new Set());
  const taken = ["Boolean", "Number", ...[...first.names.values()].flatMap((used) => [...used])];
  if (taken.includes(pageName)) pageName += "Page";
  const dataName = camelCase(`${pageName}Data`);
  const { body, styles, names, statements, events, notes, usesData } = write(
    new Set([...first.events].filter(([, contexts]) => contexts.size > 0).map(([prop]) => prop)),
  );

  const typeName = `${pageName}Props`;
  const dataType = `${pageName}Data`;
  const fields = sample.fields();
  const props = [
    ...(usesData ? [`data: ${dataType};`, `onDataChange: (data: ${dataType}) => void;`] : []),
    ...[...events].map(
      ([event, contexts]) =>
        `${event}: (${contexts.size > 0 ? `context: ${[...contexts].join(" | ")}` : ""}) => void;`,
    ),
  ];
  const code = [
    [...styles]
      .toSorted()
      .map((style) => `import "@culmen/css/${style}.css";`)
      .join("\n") +
      "\n" +
      [...names]
        .toSorted(([a], [b]) => (a < b ? -1 : 1))
        .map(([from, used]) => `import { ${[...used].toSorted().join(", ")} } from "${from}";`)
        .join("\n"),
    ...(usesData
      ? [
          fields
            ? `export interface ${dataType} {\n${indent(fields.map((field) => `${field};`).join("\n"))}\n}`
            : `export type ${dataType} = ${sample.types().join(" | ")};`,
          `export const ${dataName}: ${dataType} = ${print(sample.start())};`,
        ]
      : []),
    ...(props.length > 0 ? [`export interface ${typeName} {\n${indent(props.join("\n"))}\n}`] : []),
    [
      `export function ${pageName}(${props.length > 0 ? `props: ${typeName}` : ""}) {`,
      ...statements.map(indent),
      indent(`return ${printBlock(body)};`),
      "}",
    ].join("\n"),
  ].join("\n\n");
  return { name: pageName, code: `${code}\n`, notes: [...new Set(notes)] };
};
