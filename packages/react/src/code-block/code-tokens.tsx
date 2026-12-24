"use client";

import type { CodeHighlighter } from "@culmen/core";
import { Fragment, useMemo } from "react";

export function CodeTokens({
  code,
  language,
  highlight,
}: {
  code: string;
  language: string | null | undefined;
  highlight: CodeHighlighter | null;
}) {
  const tokens = useMemo(
    () => (highlight && language ? highlight(code, language) : null),
    [code, language, highlight],
  );
  if (!tokens) return code;
  return tokens.map(({ kind, text }, index) =>
    kind ? (
      <span key={index} data-token={kind}>
        {text}
      </span>
    ) : (
      <Fragment key={index}>{text}</Fragment>
    ),
  );
}
