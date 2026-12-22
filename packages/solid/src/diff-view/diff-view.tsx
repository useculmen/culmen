import { createMemo, createSignal, For, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  diffParts,
  diffSections,
  diffViewMessages,
  highlightCode,
  languageOf,
  pairLines,
  type ChangeDetails,
  type CodeHighlighter,
  type DiffLine,
  type DiffParts,
  type SpecProps,
} from "@culmen/core";
import type spec from "@culmen/core/specs/diff-view";
import { changeFrom } from "../change.ts";
import { useMessages } from "../locale/locale.tsx";

type DiffViewSpecProps = SpecProps<typeof spec>;

export type DiffLayout = NonNullable<DiffViewSpecProps["layout"]>;

export interface DiffViewProps
  extends
    DiffViewSpecProps,
    Omit<JSX.HTMLAttributes<HTMLElement>, keyof DiffViewSpecProps | "children"> {
  patch: string;
  fileName?: string | undefined;
  language?: string | undefined;
  highlight?: CodeHighlighter | null;
  oldText?: string | undefined;
  newText?: string | undefined;
  openFolds?: readonly number[];
  defaultOpenFolds?: readonly number[];
  onOpenFoldsChange?: (openFolds: readonly number[], details: ChangeDetails) => void;
}

interface Cell {
  line: DiffLine;
  side: "old" | "new";
}

const cellsOf = (lines: readonly DiffLine[], layout: DiffLayout): Cell[] =>
  layout === "unified"
    ? lines.map((line) => ({ line, side: line.kind === "remove" ? "old" : "new" }))
    : pairLines(lines).flatMap(({ old, new: next }) => [
        ...(old ? [{ line: old, side: "old" } as const] : []),
        ...(next ? [{ line: next, side: "new" } as const] : []),
      ]);

const textOf = ({ line, side }: Cell, parts: DiffParts): JSX.Element =>
  parts[side].get(line)?.map(({ text, kind, changed }) => {
    if (changed)
      return (
        <mark class="culmen-diff-view__word" data-token={kind ?? undefined}>
          {text}
        </mark>
      );
    return kind ? <span data-token={kind}>{text}</span> : text;
  }) ?? line.text;

const lineOf = (cell: Cell, parts: DiffParts) => {
  const { kind, oldNumber, newNumber } = cell.line;
  const text = textOf(cell, parts);
  const numbers = (
    <>
      <span class="culmen-diff-view__number" aria-hidden="true">
        {oldNumber}
      </span>
      <span class="culmen-diff-view__number" aria-hidden="true">
        {newNumber}
      </span>
    </>
  );
  if (kind === "add")
    return (
      <ins class="culmen-diff-view__line" data-kind="add">
        {numbers}
        <span class="culmen-diff-view__marker">+</span>
        <span class="culmen-diff-view__text">{text}</span>
      </ins>
    );
  if (kind === "remove")
    return (
      <del class="culmen-diff-view__line" data-kind="remove">
        {numbers}
        <span class="culmen-diff-view__marker">-</span>
        <span class="culmen-diff-view__text">{text}</span>
      </del>
    );
  const isCopy = cell.side === "old" ? "true" : undefined;
  return (
    <span class="culmen-diff-view__line" data-kind={kind} aria-hidden={isCopy}>
      {numbers}
      <span class="culmen-diff-view__marker" />
      <span class="culmen-diff-view__text">{text}</span>
    </span>
  );
};

const linesOf = ({ cells, parts }: { cells: readonly Cell[]; parts: DiffParts }) =>
  cells.map((cell) => lineOf(cell, parts));

export function DiffView(props: DiffViewProps) {
  const { t } = useMessages(diffViewMessages);
  const merged = merge(
    { layout: "unified", words: false, fold: false, highlight: highlightCode } as const,
    props,
  );
  const rest = omit(
    merged,
    "layout",
    "words",
    "fold",
    "patch",
    "fileName",
    "language",
    "highlight",
    "oldText",
    "newText",
    "openFolds",
    "defaultOpenFolds",
    "onOpenFoldsChange",
    "class",
  );
  const [uncontrolled, setUncontrolled] = createSignal<readonly number[]>(
    () => merged.defaultOpenFolds ?? [],
  );
  const openFolds = () => merged.openFolds ?? uncontrolled();
  const toggleFold = (start: number, event: Event) => {
    const open = openFolds();
    const next = open.includes(start) ? open.filter((other) => other !== start) : [...open, start];
    const details = changeFrom("trigger-press", event);
    merged.onOpenFoldsChange?.(next, details);
    if (!details.canceled) setUncontrolled(next);
  };
  const diff = createMemo(() =>
    diffSections(merged.patch, {
      fold: merged.fold,
      oldText: merged.oldText,
      newText: merged.newText,
    }),
  );
  const sections = createMemo(() => {
    const parts = diffParts(diff(), {
      highlight: merged.highlight,
      language: merged.language ?? (merged.fileName ? languageOf(merged.fileName) : null),
      words: merged.words,
    });
    return diff().sections.map((section) => ({
      ...section,
      blocks: section.blocks.map((block) => ({
        fold: block.kind === "fold" ? block : undefined,
        cells: cellsOf(block.lines, merged.layout),
        parts,
      })),
    }));
  });
  const isOpen = (start: number) => openFolds().includes(start);
  return (
    <figure {...rest} class={["culmen-diff-view", merged.class]} data-layout={merged.layout}>
      <figcaption class="culmen-diff-view__header">
        <Show when={merged.fileName}>
          <span class="culmen-diff-view__file">{merged.fileName}</span>
        </Show>
        <span class="culmen-diff-view__stats">
          <span class="culmen-diff-view__added">+{diff().additions}</span>
          <span class="culmen-diff-view__removed">−{diff().deletions}</span>
        </span>
      </figcaption>
      <pre class="culmen-diff-view__pre" tabindex="0">
        <code class="culmen-diff-view__code">
          <For each={sections()} keyed={({ key }) => key}>
            {(section) => (
              <>
                <Show when={section().header}>
                  {(header) => (
                    <span class="culmen-diff-view__line" data-kind="hunk">
                      <span class="culmen-diff-view__number" aria-hidden="true" />
                      <span class="culmen-diff-view__number" aria-hidden="true" />
                      <span class="culmen-diff-view__marker" />
                      <span class="culmen-diff-view__text">{header().text}</span>
                    </span>
                  )}
                </Show>
                <For each={section().blocks} keyed={(block) => block.fold?.start ?? block}>
                  {(block) => (
                    <>
                      <Show when={block().fold}>
                        {(fold) => (
                          <button
                            class="culmen-diff-view__fold"
                            type="button"
                            aria-expanded={isOpen(fold().start) ? "true" : "false"}
                            onClick={(event) => toggleFold(fold().start, event)}
                          >
                            <span class="culmen-diff-view__fold-label">
                              {t("diffView.unchanged", {
                                count: fold().lines.length,
                                start: fold().start,
                                end: fold().end,
                              })}
                            </span>
                          </button>
                        )}
                      </Show>
                      <Show when={!block().fold || isOpen(block().fold!.start)}>
                        {linesOf(block())}
                      </Show>
                    </>
                  )}
                </For>
              </>
            )}
          </For>
        </code>
      </pre>
    </figure>
  );
}
