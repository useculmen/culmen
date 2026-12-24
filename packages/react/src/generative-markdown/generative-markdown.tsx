"use client";

import type { DiagramLoader, MathLoader } from "@culmen/core";
import {
  toA2uiBoolean,
  toA2uiText,
  writeA2uiData,
  type A2uiSurface,
  type A2uiValue,
} from "@culmen/core/adapters/a2ui";
import {
  generativeRoot,
  generativeText,
  parseGenerativeMarkdown,
} from "@culmen/core/adapters/generative-markdown";
import { createContext, use, useLayoutEffect, useMemo, useRef, useState } from "react";
import { culmenCatalog } from "../a2ui-catalog/a2ui-catalog.ts";
import { Surface } from "../a2ui-surface/surface.tsx";
import type { A2uiCatalogs, A2uiRendererProps } from "../a2ui-surface/types.ts";
import { classes } from "../classes.ts";
import { Markdown } from "../markdown/markdown.tsx";
import { useKeptCallback } from "../use-kept.ts";
import type { GenerativeMarkdownProps } from "./types.ts";

const catalogId = "generative-markdown";

const Drawing = createContext<
  Pick<GenerativeMarkdownProps, "mention" | "citation" | "math" | "diagram"> & {
    size: NonNullable<GenerativeMarkdownProps["size"]>;
  }
>({ size: "md" });

const Parts = ({ slot }: A2uiRendererProps) => slot("children");

function Text({ node }: A2uiRendererProps) {
  const { size, mention, citation, math, diagram } = use(Drawing);
  return (
    <Markdown
      size={size}
      streaming={toA2uiBoolean(node.props["streaming"])}
      mention={mention}
      citation={citation}
      math={math}
      diagram={diagram}
    >
      {toA2uiText(node.props["text"])}
    </Markdown>
  );
}

export function GenerativeMarkdown({
  size = "md",
  streaming = false,
  catalog = culmenCatalog,
  data: givenData,
  defaultData = {},
  onDataChange,
  mention,
  citation,
  math,
  diagram,
  className,
  children,
  ...rest
}: GenerativeMarkdownProps) {
  const [entered, setEntered] = useState<A2uiValue>(defaultData);
  const data = givenData ?? entered;
  const written = useRef(data);
  useLayoutEffect(() => {
    written.current = data;
  }, [data]);
  const catalogs = useMemo(
    (): A2uiCatalogs => ({
      [catalogId]: {
        functions: catalog.functions,
        slots: { ...catalog.slots, [generativeRoot]: ["children"] },
        components: { ...catalog.components, [generativeRoot]: Parts, [generativeText]: Text },
      },
    }),
    [catalog],
  );
  const components = useMemo(
    () =>
      parseGenerativeMarkdown(children, {
        names: new Set(Object.keys(catalog.components)),
        slots: catalog.slots,
        streaming,
      }).components,
    [children, catalog, streaming],
  );
  const surface = useMemo(
    (): A2uiSurface => ({ id: catalogId, catalogId, sendDataModel: false, data, components }),
    [data, components],
  );
  const loadMath = useKeptCallback<MathLoader>(() => math!());
  const loadDiagram = useKeptCallback<DiagramLoader>(() => diagram!());
  const keptMath = math ? loadMath : undefined;
  const keptDiagram = diagram ? loadDiagram : undefined;
  const drawing = useMemo(
    () => ({ size, mention, citation, math: keptMath, diagram: keptDiagram }),
    [size, mention, citation, keptMath, keptDiagram],
  );
  return (
    <Drawing value={drawing}>
      <Surface
        {...rest}
        className={classes("culmen-generative-markdown", className)}
        data-size={size}
        surface={surface}
        catalogs={catalogs}
        streaming={streaming}
        onDataChange={(path, value, details) => {
          const next = writeA2uiData(givenData ?? written.current, path, value);
          onDataChange?.(next, details, path);
          if (details.canceled) return;
          written.current = next;
          setEntered(next);
        }}
      />
    </Drawing>
  );
}
