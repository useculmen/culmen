import {
  createContext,
  createMemo,
  For,
  merge,
  omit,
  Show,
  untrack,
  useContext,
  type Component,
} from "solid-js";
import { Dynamic, type JSX } from "@solidjs/web";
import {
  markdownMessages,
  highlightCode,
  type CodeHighlighter,
  type DiagramLoader,
  type MathLoader,
  type SpecProps,
} from "@culmen/core";
import {
  createMarkdownStream,
  type MarkdownAlign,
  type MarkdownBlock,
  type MarkdownCitation,
  type MarkdownCode,
  type MarkdownInline,
  type MarkdownMath,
  type MarkdownMention,
} from "@culmen/core/markdown";
import type spec from "@culmen/core/specs/markdown";
import { exactText } from "../hidden-text.tsx";
import { CodeTokens } from "../code-block/code-tokens.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Diagram } from "./diagram.tsx";
import { Formula } from "./formula.tsx";
import { createLoader, type Loader } from "./loader.ts";

type MarkdownSpecProps = SpecProps<typeof spec>;

export interface MarkdownProps
  extends MarkdownSpecProps, Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof MarkdownSpecProps> {
  children: string;
  highlight?: CodeHighlighter | null;
  mention?: ((mention: MarkdownMention) => JSX.Element) | undefined;
  citation?: ((citation: MarkdownCitation) => JSX.Element) | undefined;
  code?: ((code: MarkdownCode) => JSX.Element) | undefined;
  math?: MathLoader | null | undefined;
  diagram?: DiagramLoader | null | undefined;
  headingIds?: string | undefined;
}

const InHeading = createContext(false);

const Drawing = createContext<{
  highlight: () => CodeHighlighter | null;
  mention: () => MarkdownProps["mention"];
  citation: () => MarkdownProps["citation"];
  code: () => MarkdownProps["code"];
  math: Loader<MathLoader>;
  diagram: Loader<DiagramLoader>;
}>({
  highlight: () => highlightCode,
  mention: () => undefined,
  citation: () => undefined,
  code: () => undefined,
  math: createLoader(() => undefined),
  diagram: createLoader(() => undefined),
});

type View<T> = Component<{ node: T }>;
type Parent = { children: MarkdownInline[] };

export function Inlines(props: { nodes: readonly MarkdownInline[] }) {
  return (
    <For each={props.nodes} keyed={false}>
      {(node) => (
        <Dynamic component={inlineViews[node().type] as View<MarkdownInline>} node={node()} />
      )}
    </For>
  );
}

const inlineViews: Record<MarkdownInline["type"], View<never>> = {
  text: ((props) => <>{props.node.text}</>) satisfies View<{ text: string }>,
  strong: ((props) => (
    <strong>
      <Inlines nodes={props.node.children} />
    </strong>
  )) satisfies View<Parent>,
  emphasis: ((props) => (
    <em>
      <Inlines nodes={props.node.children} />
    </em>
  )) satisfies View<Parent>,
  delete: ((props) => (
    <del>
      <Inlines nodes={props.node.children} />
    </del>
  )) satisfies View<Parent>,
  code: ((props) => <code>{exactText(() => props.node.text)}</code>) satisfies View<{
    text: string;
  }>,
  link: ((props) => (
    <Show when={props.node.href} fallback={<Inlines nodes={props.node.children} />}>
      {(href) => (
        <a href={href()}>
          <Inlines nodes={props.node.children} />
        </a>
      )}
    </Show>
  )) satisfies View<Parent & { href: string | null }>,
  break: () => <br />,
  mention: ((props) => {
    const drawing = useContext(Drawing);
    const id = createMemo(() => props.node.id);
    const label = createMemo(() => props.node.label);
    const drawn = createMemo(() => {
      const draw = drawing.mention();
      const mention: MarkdownMention = { type: "mention", id: id(), label: label() };
      return (
        untrack(() => draw?.(mention)) ?? (
          <span class="culmen-markdown__mention">{mention.label}</span>
        )
      );
    });
    return <>{drawn()}</>;
  }) satisfies View<MarkdownMention>,
  citation: ((props) => {
    const drawing = useContext(Drawing);
    const id = createMemo(() => props.node.id);
    const label = createMemo(() => props.node.label);
    const drawn = createMemo(() => {
      const draw = drawing.citation();
      const citation: MarkdownCitation = { type: "citation", id: id(), label: label() };
      return untrack(() => draw?.(citation)) ?? `[${citation.label}]`;
    });
    return (
      <Show when={useContext(InHeading)} fallback={<>{drawn()}</>}>
        <span data-citation>{drawn()}</span>
      </Show>
    );
  }) satisfies View<MarkdownCitation>,
  math: ((props) => (
    <Formula node={props.node} math={useContext(Drawing).math} />
  )) satisfies View<MarkdownMath>,
};

function Blocks(props: { nodes: readonly MarkdownBlock[] }) {
  return (
    <For each={props.nodes} keyed={false}>
      {(node) => (
        <Dynamic component={blockViews[node().type] as View<MarkdownBlock>} node={node()} />
      )}
    </For>
  );
}

const Cells = (props: { tag: "th" | "td"; cells: MarkdownInline[][]; align: MarkdownAlign[] }) => (
  <For each={props.cells} keyed={false}>
    {(cell, index) => (
      <Dynamic component={props.tag} data-align={props.align[index] ?? undefined}>
        <Inlines nodes={cell()} />
      </Dynamic>
    )}
  </For>
);

type Of<K extends MarkdownBlock["type"]> = Extract<MarkdownBlock, { type: K }>;

const blockViews: Record<MarkdownBlock["type"], View<never>> = {
  heading: ((props) => (
    <Dynamic component={`h${props.node.level}`} id={props.node.id}>
      <InHeading value={true}>
        <Inlines nodes={props.node.children} />
      </InHeading>
    </Dynamic>
  )) satisfies View<Of<"heading">>,
  paragraph: ((props) => (
    <p>
      <Inlines nodes={props.node.children} />
    </p>
  )) satisfies View<Parent>,
  text: ((props) => <Inlines nodes={props.node.children} />) satisfies View<Parent>,
  code: ((props) => {
    const drawing = useContext(Drawing);
    const language = createMemo(() => props.node.language ?? undefined);
    const drawn = createMemo(() => {
      const draw = drawing.code();
      const block: MarkdownCode = {
        get code() {
          return props.node.text;
        },
        language: language(),
      };
      return (
        untrack(() => draw?.(block)) ?? (
          <pre tabindex="0">
            <code data-language={block.language}>
              <CodeTokens
                code={block.code}
                language={block.language}
                highlight={drawing.highlight()}
              />
            </code>
          </pre>
        )
      );
    });
    return <>{drawn()}</>;
  }) satisfies View<Of<"code">>,
  diagram: ((props) => (
    <Diagram node={props.node} diagram={useContext(Drawing).diagram} />
  )) satisfies View<Of<"diagram">>,
  math: ((props) => (
    <Formula node={props.node} math={useContext(Drawing).math} block />
  )) satisfies View<MarkdownMath>,
  quote: ((props) => (
    <blockquote>
      <Blocks nodes={props.node.children} />
    </blockquote>
  )) satisfies View<Of<"quote">>,
  list: ((props) => {
    const { t } = useMessages(markdownMessages);
    return (
      <Dynamic
        component={props.node.ordered ? "ol" : "ul"}
        start={props.node.ordered && props.node.start !== 1 ? props.node.start : undefined}
      >
        <For each={props.node.items} keyed={false}>
          {(item) => (
            <li>
              <Show when={item().checked !== null}>
                <input
                  type="checkbox"
                  disabled
                  defaultChecked={item().checked === true}
                  aria-label={item().checked ? t("markdown.taskDone") : t("markdown.taskNotDone")}
                />
              </Show>
              <Blocks nodes={item().children} />
            </li>
          )}
        </For>
      </Dynamic>
    );
  }) satisfies View<Of<"list">>,
  table: ((props) => (
    <table>
      <thead>
        <tr>
          <Cells tag="th" cells={props.node.head} align={props.node.align} />
        </tr>
      </thead>
      <tbody>
        <For each={props.node.rows} keyed={false}>
          {(row) => (
            <tr>
              <Cells tag="td" cells={row()} align={props.node.align} />
            </tr>
          )}
        </For>
      </tbody>
    </table>
  )) satisfies View<Of<"table">>,
  rule: () => <hr />,
};

export function Markdown(props: MarkdownProps) {
  const merged = merge({ size: "md", streaming: false, highlight: highlightCode } as const, props);
  const rest = omit(
    merged,
    "size",
    "streaming",
    "class",
    "children",
    "highlight",
    "mention",
    "citation",
    "code",
    "math",
    "diagram",
    "headingIds",
  );
  const hasMath = createMemo(() => Boolean(merged.math));
  const hasDiagrams = createMemo(() => Boolean(merged.diagram));
  const headingIds = createMemo(() => merged.headingIds);
  const read = createMemo(() => {
    const prefix = headingIds();
    return createMarkdownStream({
      math: hasMath(),
      diagrams: hasDiagrams(),
      ...(prefix === undefined ? {} : { headingIds: prefix }),
    });
  });
  const snapshot = createMemo(() => read()(merged.children, !merged.streaming));
  const mention = createMemo(() => merged.mention);
  const citation = createMemo(() => merged.citation);
  const code = createMemo(() => merged.code);
  const math = createLoader(() => merged.math);
  const diagram = createLoader(() => merged.diagram);
  return (
    <div
      {...rest}
      class={["culmen-prose culmen-markdown", merged.class]}
      data-size={merged.size}
      data-streaming={merged.streaming ? "" : undefined}
      aria-busy={merged.streaming ? "true" : undefined}
    >
      <Drawing
        value={{ highlight: () => merged.highlight, mention, citation, code, math, diagram }}
      >
        <Blocks nodes={[...snapshot().settled, ...snapshot().pending]} />
      </Drawing>
    </div>
  );
}
