"use client";

import { findMatches, markPassages } from "@culmen/core";
import { classes } from "../classes.ts";
import type { HighlightProps } from "./types.ts";

export function Highlight({ text, query = [], passages = [], className, ...rest }: HighlightProps) {
  const parts = markPassages(text, [...findMatches(text, query), ...passages]);
  return (
    <span {...rest} className={classes("culmen-highlight", className)}>
      {parts.map((part, index) =>
        part.marked ? (
          <mark key={index} className="culmen-highlight__mark">
            {part.text}
          </mark>
        ) : (
          part.text
        ),
      )}
    </span>
  );
}
