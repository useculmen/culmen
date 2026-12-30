import { highlightCode } from "@culmen/core";
import {
  createMarkdownStream,
  type MarkdownAlign,
  type MarkdownBlock,
  type MarkdownInline,
} from "@culmen/core/markdown";
import { memo, useMemo, type ReactNode } from "react";
import { classes } from "../classes.ts";
import { ExactText } from "../hidden-text.tsx";
import { CodeTokens } from "../code-block/code-tokens.tsx";
import { LibraryProvider, LoadedDiagram, LoadedFormula } from "./loaded.tsx";
import { TaskMark } from "./task-mark.tsx";
import type { MarkdownProps } from "./types.ts";

type Of<K extends MarkdownBlock["type"]> = Extract<MarkdownBlock, { type: K }>;

type Drawing = Pick<MarkdownProps, "mention" | "citation" | "code"> & {
  highlight: NonNullable<MarkdownProps["highlight"]> | null;
};

const plain: Drawing = {
  highlight: highlightCode,
  mention: undefined,
  citation: undefined,
  code: undefined,
};

type Node = MarkdownBlock | MarkdownInline;

const knownUse = new WeakMap<Node, boolean>();

const findUse = (node: Node): boolean => {
  if (node.type === "mention" || node.type === "citation") return true;
  if (node.type === "code") return "language" in node;
  if (node.type === "list") return node.items.some(({ children }) => children.some(usesDrawing));
  if (node.type === "table") return [node.head, ...node.rows].flat(2).some(usesDrawing);
  return "children" in node && node.children.some(usesDrawing);
};

const usesDrawing = (node: Node): boolean => {
  const known = knownUse.get(node);
  if (known !== undefined) return known;
  const found = findUse(node);
  knownUse.set(node, found);
  return found;
};

interface Place {
  drawing: Drawing;
  isInHeading?: boolean;
}

const sameNodes = (
  before: Place & { nodes: readonly Node[] },
  after: Place & { nodes: readonly Node[] },
) =>
  before.nodes === after.nodes &&
  before.isInHeading === after.isInHeading &&
  (before.drawing === after.drawing || !after.nodes.some(usesDrawing));

const sameNode = (before: Place & { node: Node }, after: Place & { node: Node }) =>
  before.node === after.node &&
  before.isInHeading === after.isInHeading &&
  (before.drawing === after.drawing || !usesDrawing(after.node));

const Mention = memo(function Mention({
  id,
  label,
  draw,
}: {
  id: string;
  label: string;
  draw: Drawing["mention"];
}) {
  return (
    draw?.({ type: "mention", id, label }) ?? (
      <span className="culmen-markdown__mention">{label}</span>
    )
  );
});

const Citation = memo(function Citation({
  id,
  label,
  draw,
  isInHeading,
}: {
  id: string;
  label: string;
  draw: Drawing["citation"];
  isInHeading: boolean;
}) {
  const drawn = draw?.({ type: "citation", id, label }) ?? `[${label}]`;
  return isInHeading ? <span data-citation="">{drawn}</span> : drawn;
});

const drawInline = (node: MarkdownInline, { drawing, isInHeading = false }: Place): ReactNode => {
  if (node.type === "text") return node.text;
  if (node.type === "math") return <LoadedFormula node={node} />;
  if (node.type === "code")
    return (
      <code>
        <ExactText text={node.text} />
      </code>
    );
  if (node.type === "break") return <br />;
  if (node.type === "mention")
    return <Mention id={node.id} label={node.label} draw={drawing.mention} />;
  if (node.type === "citation")
    return (
      <Citation id={node.id} label={node.label} draw={drawing.citation} isInHeading={isInHeading} />
    );
  const content = <KeptInlines nodes={node.children} drawing={drawing} isInHeading={isInHeading} />;
  if (node.type === "link") return node.href ? <a href={node.href}>{content}</a> : content;
  if (node.type === "strong") return <strong>{content}</strong>;
  if (node.type === "emphasis") return <em>{content}</em>;
  return <del>{content}</del>;
};

const Inline = memo(function Inline({ node, ...place }: Place & { node: MarkdownInline }) {
  return drawInline(node, place);
}, sameNode);

export function Inlines({
  nodes,
  drawing = plain,
  isInHeading = false,
}: Partial<Place> & { nodes: readonly MarkdownInline[] }) {
  return (
    <>
      {nodes.map((node, index) => (
        <Inline key={index} node={node} drawing={drawing} isInHeading={isInHeading} />
      ))}
    </>
  );
}

const KeptInlines = memo(function KeptInlines(props: Place & { nodes: readonly MarkdownInline[] }) {
  return <Inlines {...props} />;
}, sameNodes);

const Source = ({
  text,
  language,
  highlight,
}: {
  text: string;
  language: string | null;
  highlight: Drawing["highlight"];
}) => (
  <pre tabIndex={0}>
    <code data-language={language ?? undefined}>
      <CodeTokens code={text} language={language} highlight={highlight} />
    </code>
  </pre>
);

const Code = ({ node, drawing }: { node: Of<"code">; drawing: Drawing }) =>
  drawing.code?.({ code: node.text, language: node.language ?? undefined }) ?? (
    <Source text={node.text} language={node.language} highlight={drawing.highlight} />
  );

function List({ node, drawing }: { node: Of<"list">; drawing: Drawing }) {
  const items = node.items.map(({ checked, children }, index) => (
    <li key={index}>
      {checked !== null && <TaskMark checked={checked} />}
      <Blocks nodes={children} drawing={drawing} />
    </li>
  ));
  if (!node.ordered) return <ul>{items}</ul>;
  return <ol start={node.start === 1 ? undefined : node.start}>{items}</ol>;
}

const cells = (
  Tag: "th" | "td",
  row: readonly MarkdownInline[][],
  align: readonly MarkdownAlign[],
  drawing: Drawing,
) => (
  <tr>
    {row.map((cell, index) => (
      <Tag key={index} data-align={align[index] ?? undefined}>
        <KeptInlines nodes={cell} drawing={drawing} />
      </Tag>
    ))}
  </tr>
);

const Table = ({ node, drawing }: { node: Of<"table">; drawing: Drawing }) => (
  <table>
    <thead>{cells("th", node.head, node.align, drawing)}</thead>
    <tbody>
      {node.rows.map((row, index) => (
        <Row key={index} row={row} align={node.align} drawing={drawing} />
      ))}
    </tbody>
  </table>
);

interface RowProps {
  row: readonly MarkdownInline[][];
  align: readonly MarkdownAlign[];
  drawing: Drawing;
}

const Row = memo(
  function Row({ row, align, drawing }: RowProps) {
    return cells("td", row, align, drawing);
  },
  (before, after) =>
    before.row === after.row &&
    before.align === after.align &&
    (before.drawing === after.drawing || !after.row.flat().some(usesDrawing)),
);

const Block = memo(function Block({ node, drawing }: Place & { node: MarkdownBlock }) {
  if (node.type === "code") return <Code node={node} drawing={drawing} />;
  if (node.type === "math") return <LoadedFormula node={node} block />;
  if (node.type === "diagram") return <LoadedDiagram text={node.text} open={Boolean(node.open)} />;
  if (node.type === "list") return <List node={node} drawing={drawing} />;
  if (node.type === "table") return <Table node={node} drawing={drawing} />;
  if (node.type === "rule") return <hr />;
  if (node.type === "quote")
    return (
      <blockquote>
        <Blocks nodes={node.children} drawing={drawing} />
      </blockquote>
    );
  const isHeading = node.type === "heading";
  const content = <KeptInlines nodes={node.children} drawing={drawing} isInHeading={isHeading} />;
  if (isHeading) {
    const Heading = `h${node.level}` as const;
    return <Heading id={node.id}>{content}</Heading>;
  }
  return node.type === "paragraph" ? <p>{content}</p> : content;
}, sameNode);

const Blocks = memo(function Blocks({
  nodes,
  drawing,
}: Place & { nodes: readonly MarkdownBlock[] }) {
  return (
    <>
      {nodes.map((node, index) => (
        <Block key={index} node={node} drawing={drawing} />
      ))}
    </>
  );
}, sameNodes);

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
  const drawing = useMemo(
    () => ({ highlight, mention, citation, code }),
    [highlight, mention, citation, code],
  );
  const blocks = <Blocks nodes={[...settled, ...pending]} drawing={drawing} />;
  return (
    <div
      {...rest}
      className={classes("culmen-prose culmen-markdown", className)}
      data-size={size}
      data-streaming={streaming ? "" : undefined}
      aria-busy={streaming ? "true" : undefined}
    >
      {hasMath || hasDiagrams ? (
        <LibraryProvider math={math} diagram={diagram}>
          {blocks}
        </LibraryProvider>
      ) : (
        blocks
      )}
    </div>
  );
}
