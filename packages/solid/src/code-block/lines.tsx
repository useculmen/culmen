import { createMemo, createSignal, For, onFlush, Show, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  foldedLength,
  keepEqual,
  lineNumberDigits,
  splitLines,
  type ChangeDetails,
} from "@culmen/core";
import { Button } from "../button/button.tsx";
import { changeFrom } from "../change.ts";

export interface LinesProps {
  lineNumbers?: boolean;
  startLine?: number;
  markedLines?: readonly number[];
  foldAfter?: number;
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean, details: ChangeDetails) => void;
}

export const linesKeys = [
  "lineNumbers",
  "startLine",
  "markedLines",
  "foldAfter",
  "expanded",
  "defaultExpanded",
  "onExpandedChange",
] as const;

export function createLines<T extends { text: string }>(
  props: LinesProps,
  parts: () => readonly T[],
) {
  const split = () =>
    Boolean(props.lineNumbers || props.markedLines?.length || props.foldAfter !== undefined);
  const all = createMemo<T[][]>((last) => keepEqual(last, split() ? splitLines(parts()) : []));
  const start = () => props.startLine ?? 1;
  const marked = createMemo(() => new Set(props.markedLines));
  const folded = () => foldedLength(all().length, props.foldAfter);
  const [shown, setShown] = createSignal(untrack(() => props.defaultExpanded ?? false));
  const expanded = () => props.expanded ?? shown();
  const visible = createMemo(() => {
    const length = folded();
    return length === undefined || expanded() ? all() : all().slice(0, length);
  });
  const toggle = (event: MouseEvent & { currentTarget: HTMLButtonElement }) => {
    const button = event.currentTarget;
    const next = !expanded();
    const details = changeFrom("trigger-press", event);
    props.onExpandedChange?.(next, details);
    if (details.canceled) return;
    if (props.expanded === undefined) setShown(next);
    if (!next) onFlush(() => button.scrollIntoView({ block: "nearest" }));
  };
  return {
    split,
    total: () => all().length,
    visible,
    start,
    marked: (line: number) => marked().has(line),
    digits: () =>
      props.lineNumbers
        ? { "--culmen-code-block-digits": lineNumberDigits(start(), all().length) }
        : undefined,
    foldable: () => folded() !== undefined,
    expanded,
    toggle,
  };
}

export type Lines<T extends { text: string }> = ReturnType<typeof createLines<T>>;

export function LineList<T extends { text: string }>(props: {
  lines: Lines<T>;
  children: (part: () => T) => JSX.Element;
}) {
  return (
    <For each={props.lines.visible()} keyed={false}>
      {(line, index) => {
        const number = () => props.lines.start() + index;
        const content = () => (
          <For each={line()} keyed={false}>
            {(part) => <>{props.children(part)}</>}
          </For>
        );
        return (
          <Show
            when={props.lines.marked(number())}
            fallback={
              <span class="culmen-code-block__line" data-line={number()}>
                {content()}
              </span>
            }
          >
            <mark class="culmen-code-block__line" data-line={number()}>
              {content()}
            </mark>
          </Show>
        );
      }}
    </For>
  );
}

export function FoldButton(props: { lines: Lines<{ text: string }>; children: string }) {
  return (
    <Show when={props.lines.foldable()}>
      <Button
        class="culmen-code-block__fold"
        variant="ghost"
        size="sm"
        aria-expanded={props.lines.expanded() ? "true" : "false"}
        onClick={props.lines.toggle}
      >
        {props.children}
      </Button>
    </Show>
  );
}
