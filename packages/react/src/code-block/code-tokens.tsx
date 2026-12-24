"use client";

import type { CodeHighlighter, CodeToken } from "@culmen/core";
import { useMemo } from "react";

export const Token = ({ kind, text }: CodeToken) =>
  kind ? <span data-token={kind}>{text}</span> : text;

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
  return tokens ? tokens.map((token, index) => <Token key={index} {...token} />) : code;
}
