"use client";

import { pairLines, type DiffLine, type DiffParts } from "@culmen/core";
import { memo } from "react";
import { ExactText } from "../hidden-text.tsx";
import type { DiffLayout } from "./types.ts";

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

function Text({ cell: { line, side }, parts }: { cell: Cell; parts: DiffParts }) {
  const found = parts[side].get(line);
  if (!found) return <ExactText text={withoutReturn(line.text)} />;
  return found.map(({ text: whole, kind, changed }, index, all) => {
    const text = index === all.length - 1 ? withoutReturn(whole) : whole;
    if (changed)
      return (
        <mark key={index} className="culmen-diff-view__word" data-token={kind ?? undefined}>
          <ExactText text={text} />
        </mark>
      );
    return kind ? (
      <span key={index} data-token={kind}>
        <ExactText text={text} />
      </span>
    ) : (
      <ExactText key={index} text={text} />
    );
  });
}

function Line({ cell, parts }: { cell: Cell; parts: DiffParts }) {
  const { kind, oldNumber, newNumber } = cell.line;
  const Tag = kind === "add" ? "ins" : kind === "remove" ? "del" : "span";
  const isCopy = Tag === "span" && cell.side === "old";
  return (
    <Tag
      className="culmen-diff-view__line"
      data-kind={kind}
      aria-hidden={isCopy ? "true" : undefined}
    >
      <span className="culmen-diff-view__number" aria-hidden="true">
        {oldNumber}
      </span>
      <span className="culmen-diff-view__number" aria-hidden="true">
        {newNumber}
      </span>
      <span className="culmen-diff-view__marker">
        {kind === "add" ? "+" : kind === "remove" ? "-" : undefined}
      </span>
      <span className="culmen-diff-view__text">
        <Text cell={cell} parts={parts} />
      </span>
    </Tag>
  );
}

interface LinesProps {
  lines: readonly DiffLine[];
  layout: DiffLayout;
  parts: DiffParts;
}

const Lines = memo(({ lines, layout, parts }: LinesProps) =>
  cellsOf(lines, layout).map((cell, index) => <Line key={index} cell={cell} parts={parts} />),
);

export function DiffLines(props: LinesProps) {
  return <Lines {...props} />;
}
