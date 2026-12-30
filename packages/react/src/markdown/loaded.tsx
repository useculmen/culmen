"use client";

import type { DiagramLoader, MathLoader } from "@culmen/core";
import type { MarkdownMath } from "@culmen/core/markdown";
import { createContext, memo, use, useMemo, type ReactNode } from "react";
import { Diagram } from "./diagram.tsx";
import { Formula } from "./formula.tsx";
import { useLoader, type Loader } from "./loader.ts";
import type { MarkdownProps } from "./types.ts";

const Libraries = createContext<{ math: Loader<MathLoader>; diagram: Loader<DiagramLoader> }>({
  math: { library: undefined, load: () => {} },
  diagram: { library: undefined, load: () => {} },
});

const KeptFormula = memo(Formula);
const KeptDiagram = memo(Diagram);

export function LibraryProvider({
  math,
  diagram,
  children,
}: Pick<MarkdownProps, "math" | "diagram"> & { children: ReactNode }) {
  const { library: mathLibrary, load: loadMath } = useLoader(math);
  const { library: diagramLibrary, load: loadDiagram } = useLoader(diagram);
  const libraries = useMemo(
    () => ({
      math: { library: mathLibrary, load: loadMath },
      diagram: { library: diagramLibrary, load: loadDiagram },
    }),
    [mathLibrary, loadMath, diagramLibrary, loadDiagram],
  );
  return <Libraries value={libraries}>{children}</Libraries>;
}

export function LoadedFormula({ node, block = false }: { node: MarkdownMath; block?: boolean }) {
  const { library, load } = use(Libraries).math;
  return (
    <KeptFormula
      text={node.text}
      source={node.source}
      display={node.display}
      open={Boolean(node.open)}
      block={block}
      library={library}
      load={load}
    />
  );
}

export function LoadedDiagram({ text, open }: { text: string; open: boolean }) {
  const { library, load } = use(Libraries).diagram;
  return <KeptDiagram text={text} open={open} library={library} load={load} />;
}
