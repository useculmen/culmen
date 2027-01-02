import { createMemo, createSignal, For, merge, omit, onCleanup, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  changesIn,
  diffParts,
  diffSections,
  diffViewMessages,
  highlightCode,
  hunkChange,
  hunkNews,
  hunkState,
  languageOf,
  pairLines,
  type ChangeDetails,
  type CodeHighlighter,
  type DiffLine,
  type DiffParts,
  type HunkNews,
  type SpecProps,
} from "@culmen/core";
import type { StagedChange } from "@culmen/core/engines/operate";
import type spec from "@culmen/core/specs/diff-view";
import { exactText } from "../hidden-text.tsx";
import { Button } from "../button/button.tsx";
import { changeFrom } from "../change.ts";
import { useMessages } from "../locale/locale.tsx";
import { createSpeaker } from "../speaker.ts";

type DiffViewSpecProps = SpecProps<typeof spec>;

export type DiffLayout = NonNullable<DiffViewSpecProps["layout"]>;

type AnswerHandler = (ids: readonly string[], details: ChangeDetails) => void;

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
  changes?: readonly StagedChange[] | undefined;
  onKeep?: AnswerHandler | undefined;
  onUndo?: AnswerHandler | undefined;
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

const withoutReturn = (text: string) => text.replace(/\r$/, "");

const textOf = ({ line, side }: Cell, parts: DiffParts): JSX.Element =>
  parts[side].get(line)?.map(({ text: whole, kind, changed }, index, all) => {
    const text = index === all.length - 1 ? withoutReturn(whole) : whole;
    if (changed)
      return (
        <mark class="culmen-diff-view__word" data-token={kind ?? undefined}>
          {exactText(() => text)}
        </mark>
      );
    return kind ? <span data-token={kind}>{exactText(() => text)}</span> : exactText(() => text);
  }) ?? exactText(() => withoutReturn(line.text));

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
    "changes",
    "onKeep",
    "onUndo",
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
  const changes = createMemo(() => changesIn(merged.changes ?? [], merged.fileName));
  const problemOf = ({ problem }: StagedChange) =>
    problem?.status === "rejected" ? problem.message : t("diffView.conflict");
  const news = createMemo<HunkNews>((last) => hunkNews(last, changes()));
  const announcement = () =>
    news()
      .results.map(([state, found]) =>
        found.length > 1
          ? t("diffView.results", { count: found.length, result: t(`diffView.${state}`) })
          : t("diffView.result", {
              label: found[0]!.label,
              result: state === "problem" ? problemOf(found[0]!) : t(`diffView.${state}`),
            }),
      )
      .join(". ");
  let pre!: HTMLPreElement;
  const keepFocus = (part: () => HTMLElement | undefined) =>
    onCleanup(() => {
      if (part()?.contains(document.activeElement)) pre.focus({ preventScroll: true });
    });
  const changeBar = (change: () => StagedChange, line: () => number) => {
    let bar: HTMLSpanElement | undefined;
    keepFocus(() => bar);
    const state = () => hunkState(change());
    const name = () => t("diffView.change", { label: change().label, line: line() });
    const isSettled = (status: StagedChange["status"]) =>
      change().saving || change().status === status;
    return (
      <span
        ref={bar}
        class="culmen-diff-view__change"
        role="group"
        aria-label={name()}
        data-state={state()}
      >
        <span class="culmen-diff-view__change-label">{change().label}</span>
        <span class="culmen-diff-view__change-state">{t(`diffView.${state()}`)}</span>
        <Show when={state() === "problem"}>
          <span class="culmen-diff-view__problem">{problemOf(change())}</span>
        </Show>
        <span class="culmen-diff-view__actions">
          <Show when={merged.onKeep}>
            <Button
              class="culmen-diff-view__keep"
              variant="outline"
              size="sm"
              aria-label={t("diffView.keepChange", { change: name() })}
              aria-disabled={isSettled("kept") ? "true" : undefined}
              onClick={(event) => {
                if (!isSettled("kept"))
                  merged.onKeep?.([change().id], changeFrom("keep-press", event));
              }}
            >
              {t("diffView.keep")}
            </Button>
          </Show>
          <Show when={merged.onUndo}>
            <Button
              class="culmen-diff-view__undo"
              variant="ghost"
              size="sm"
              aria-label={t("diffView.undoChange", { change: name() })}
              aria-disabled={isSettled("undone") ? "true" : undefined}
              onClick={(event) => {
                if (!isSettled("undone"))
                  merged.onUndo?.([change().id], changeFrom("undo-press", event));
              }}
            >
              {t("diffView.undo")}
            </Button>
          </Show>
        </span>
      </span>
    );
  };
  return (
    <figure {...rest} class={["culmen-diff-view", merged.class]} data-layout={merged.layout}>
      <figcaption class="culmen-diff-view__header">
        <Show when={merged.fileName}>
          <span class="culmen-diff-view__file" translate="no">
            {merged.fileName}
          </span>
        </Show>
        <span class="culmen-diff-view__stats">
          <span class="culmen-diff-view__added">+{diff().additions}</span>
          <span class="culmen-diff-view__removed">−{diff().deletions}</span>
        </span>
      </figcaption>
      <pre ref={pre} class="culmen-diff-view__pre" tabindex="0">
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
                <Show when={hunkChange(changes(), section().key)}>
                  {(change) => changeBar(change, () => section().line)}
                </Show>
                <For each={section().blocks} keyed={(block) => block.fold?.start ?? block}>
                  {(block) => {
                    let toggle: HTMLButtonElement | undefined;
                    keepFocus(() => toggle);
                    return (
                      <>
                        <Show when={block().fold}>
                          {(fold) => (
                            <button
                              ref={toggle}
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
                    );
                  }}
                </For>
              </>
            )}
          </For>
        </code>
      </pre>
      <Show when={merged.changes}>
        <span
          class="culmen-diff-view__status"
          role="status"
          ref={createSpeaker(() => ({ level: "quiet" }))}
        >
          {announcement()}
        </span>
      </Show>
    </figure>
  );
}
