"use client";

import { highlightCode, markdownMessages, type DiagramLoader, type MathLoader } from "@culmen/core";
import {
  createMarkdownStream,
  type MarkdownAlign,
  type MarkdownBlock,
  type MarkdownInline,
  type MarkdownMath,
} from "@culmen/core/markdown";
import { createContext, memo, use, useMemo, type ReactNode } from "react";
import { classes } from "../classes.ts";
import { ExactText } from "../hidden-text.tsx";
import { CodeTokens } from "../code-block/code-tokens.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Diagram } from "./diagram.tsx";
import { Formula } from "./formula.tsx";
import { useLoader, type Loader } from "./loader.ts";
import type { MarkdownProps } from "./types.ts";

type Of<K extends MarkdownBlock["type"]> = Extract<MarkdownBlock, { type: K }>;

const InHeading = createContext(false);

const Drawing = createContext<
  Pick<MarkdownProps, "mention" | "citation" | "code"> & {
    highlight: NonNullable<MarkdownProps["highlight"]> | null;
    math: Loader<MathLoader>;
    diagram: Loader<DiagramLoader>;
  }
>({
  highlight: highlightCode,
  mention: undefined,
  citation: undefined,
  code: undefined,
  math: { library: undefined, load: () => {} },
  diagram: { library: undefined, load: () => {} },
});

const KeptFormula = memo(Formula);
const KeptDiagram = memo(Diagram);

const DrawnMath = ({ node, block = false }: { node: MarkdownMath; block?: boolean }) => {
  const { library, load } = use(Drawing).math;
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
};

const DrawnDiagram = ({ node }: { node: Of<"diagram"> }) => {
  const { library, load } = use(Drawing).diagram;
  return <KeptDiagram text={node.text} open={Boolean(node.open)} library={library} load={load} />;
};

const Reference = memo(function Reference({
  type,
  id,
  label,
}: {
  type: "mention" | "citation";
  id: string;
  label: string;
}) {
  const { mention, citation } = use(Drawing);
  const isInHeading = use(InHeading);
  if (type === "mention")
    return (
      mention?.({ type, id, label }) ?? <span className="culmen-markdown__mention">{label}</span>
    );
  const drawn = citation?.({ type, id, label }) ?? `[${label}]`;
  return isInHeading ? <span data-citation="">{drawn}</span> : drawn;
});

const drawInline = (node: MarkdownInline): ReactNode => {
  if (node.type === "text") return node.text;
  if (node.type === "math") return <DrawnMath node={node} />;
  if (node.type === "code")
    return (
      <code>
        <ExactText text={node.text} />
      </code>
    );
  if (node.type === "break") return <br />;
  if (node.type === "mention" || node.type === "citation")
    return <Reference type={node.type} id={node.id} label={node.label} />;
  const content = <KeptInlines nodes={node.children} />;
  if (node.type === "link") return node.href ? <a href={node.href}>{content}</a> : content;
  if (node.type === "strong") return <strong>{content}</strong>;
  if (node.type === "emphasis") return <em>{content}</em>;
  return <del>{content}</del>;
};

const Inline = memo(function Inline({ node }: { node: MarkdownInline }) {
  return drawInline(node);
});

export function Inlines({ nodes }: { nodes: readonly MarkdownInline[] }) {
  return (
    <>
      {nodes.map((node, index) => (
        <Inline key={index} node={node} />
      ))}
    </>
  );
}

const KeptInlines = memo(Inlines);

const Source = ({ text, language }: { text: string; language: string | null }) => (
  <pre tabIndex={0}>
    <code data-language={language ?? undefined}>
      <CodeTokens code={text} language={language} highlight={use(Drawing).highlight} />
    </code>
  </pre>
);

function Code({ text, language }: { text: string; language: string | null }) {
  const { code } = use(Drawing);
  return (
    code?.({ code: text, language: language ?? undefined }) ?? (
      <Source text={text} language={language} />
    )
  );
}

function List({ node }: { node: Of<"list"> }) {
  const { t } = useMessages(markdownMessages);
  const items = node.items.map(({ checked, children }, index) => (
    <li key={index}>
      {checked !== null && (
        <input
          type="checkbox"
          disabled
          checked={checked}
          aria-label={checked ? t("markdown.taskDone") : t("markdown.taskNotDone")}
        />
      )}
      <Blocks nodes={children} />
    </li>
  ));
  if (!node.ordered) return <ul>{items}</ul>;
  return <ol start={node.start === 1 ? undefined : node.start}>{items}</ol>;
}

const cells = (
  Tag: "th" | "td",
  row: readonly MarkdownInline[][],
  align: readonly MarkdownAlign[],
) => (
  <tr>
    {row.map((cell, index) => (
      <Tag key={index} data-align={align[index] ?? undefined}>
        <KeptInlines nodes={cell} />
      </Tag>
    ))}
  </tr>
);

const Table = ({ node }: { node: Of<"table"> }) => (
  <table>
    <thead>{cells("th", node.head, node.align)}</thead>
    <tbody>
      {node.rows.map((row, index) => (
        <Row key={index} row={row} align={node.align} />
      ))}
    </tbody>
  </table>
);

const Row = memo(function Row({
  row,
  align,
}: {
  row: readonly MarkdownInline[][];
  align: readonly MarkdownAlign[];
}) {
  return cells("td", row, align);
});

const Block = memo(function Block({ node }: { node: MarkdownBlock }) {
  if (node.type === "code") return <Code text={node.text} language={node.language} />;
  if (node.type === "math") return <DrawnMath node={node} block />;
  if (node.type === "diagram") return <DrawnDiagram node={node} />;
  if (node.type === "list") return <List node={node} />;
  if (node.type === "table") return <Table node={node} />;
  if (node.type === "rule") return <hr />;
  if (node.type === "quote")
    return (
      <blockquote>
        <Blocks nodes={node.children} />
      </blockquote>
    );
  const content = <KeptInlines nodes={node.children} />;
  if (node.type === "heading") {
    const Heading = `h${node.level}` as const;
    return (
      <Heading id={node.id}>
        <InHeading value={true}>{content}</InHeading>
      </Heading>
    );
  }
  return node.type === "paragraph" ? <p>{content}</p> : content;
});

const Blocks = memo(function Blocks({ nodes }: { nodes: readonly MarkdownBlock[] }) {
  return (
    <>
      {nodes.map((node, index) => (
        <Block key={index} node={node} />
      ))}
    </>
  );
});

export function Markdown({
  size = "md",
  streaming = false,
  highlight = highlightCode,
  mention,
  citation,
  code,
  math,
  diagram,
  headingIds,
  className,
  children,
  ...rest
}: MarkdownProps) {
  const hasMath = Boolean(math);
  const hasDiagrams = Boolean(diagram);
  const read = useMemo(
    () =>
      createMarkdownStream({
        math: hasMath,
        diagrams: hasDiagrams,
        ...(headingIds === undefined ? {} : { headingIds }),
      }),
    [hasMath, hasDiagrams, headingIds],
  );
  const { settled, pending } = useMemo(
    () => read(children, !streaming),
    [read, children, streaming],
  );
  const { library: mathLibrary, load: loadMath } = useLoader(math);
  const { library: diagramLibrary, load: loadDiagram } = useLoader(diagram);
  const drawing = useMemo(
    () => ({
      highlight,
      mention,
      citation,
      code,
      math: { library: mathLibrary, load: loadMath },
      diagram: { library: diagramLibrary, load: loadDiagram },
    }),
    [highlight, mention, citation, code, mathLibrary, loadMath, diagramLibrary, loadDiagram],
  );
  return (
    <div
      {...rest}
      className={classes("culmen-prose culmen-markdown", className)}
      data-size={size}
      data-streaming={streaming ? "" : undefined}
      aria-busy={streaming ? "true" : undefined}
    >
      <Drawing value={drawing}>
        <Blocks nodes={[...settled, ...pending]} />
      </Drawing>
    </div>
  );
}
