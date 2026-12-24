"use client";

import { foldedLength, lineNumberDigits, splitLines } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { useMemo, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Button } from "../button/button.tsx";
import type { LinesProps } from "./types.ts";

export function useLines<T extends { text: string }>(
  {
    lineNumbers,
    startLine: start = 1,
    markedLines,
    foldAfter,
    expanded: given,
    defaultExpanded = false,
    onExpandedChange,
  }: LinesProps,
  parts: readonly T[],
) {
  const isSplit = Boolean(lineNumbers || markedLines?.length || foldAfter !== undefined);
  const all = useMemo(() => (isSplit ? splitLines(parts) : []), [isSplit, parts]);
  const [shown, setShown] = useState(defaultExpanded);
  const expanded = given ?? shown;
  const folded = foldedLength(all.length, foldAfter);
  const digits = {
    "--culmen-code-block-digits": lineNumberDigits(start, all.length),
  } as CSSProperties;
  return {
    isSplit,
    total: all.length,
    visible: folded === undefined || expanded ? all : all.slice(0, folded),
    start,
    markedLines,
    digits: lineNumbers ? digits : undefined,
    isFoldable: folded !== undefined,
    expanded,
    toggle: (event: MouseEvent<HTMLButtonElement>) => {
      const button = event.currentTarget;
      const details = changeFrom("trigger-press", event.nativeEvent);
      flushSync(() => {
        onExpandedChange?.(!expanded, details);
        if (!details.canceled && given === undefined) setShown(!expanded);
      });
      if (expanded && !details.canceled) button.scrollIntoView({ block: "nearest" });
    },
  };
}

export type Lines<T extends { text: string }> = ReturnType<typeof useLines<T>>;

export function LineList<T extends { text: string }>({
  lines: { visible, start, markedLines },
  draw,
}: {
  lines: Lines<T>;
  draw: (part: T, index: number) => ReactNode;
}) {
  const marked = new Set(markedLines);
  return (
    <>
      {visible.map((line, index) => {
        const Line = marked.has(start + index) ? "mark" : "span";
        return (
          <Line key={index} className="culmen-code-block__line" data-line={start + index}>
            {line.map(draw)}
          </Line>
        );
      })}
    </>
  );
}

export function FoldButton({
  lines: { isFoldable, expanded, toggle },
  children,
}: {
  lines: Lines<{ text: string }>;
  children: string;
}) {
  if (!isFoldable) return null;
  return (
    <Button
      className="culmen-code-block__fold"
      variant="ghost"
      size="sm"
      aria-expanded={expanded}
      onClick={toggle}
    >
      {children}
    </Button>
  );
}
