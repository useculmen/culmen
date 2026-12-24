"use client";

import { codeBlockMessages, highlightCode, type CodeToken } from "@culmen/core";
import { copiedIcon, copyIcon } from "@culmen/icons";
import { useMemo } from "react";
import { classes } from "../classes.ts";
import { useCopy } from "../copy.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { speakQuietly } from "../speak.ts";
import { Token } from "./code-tokens.tsx";
import { FoldButton, LineList, useLines } from "./lines.tsx";
import type { CodeBlockProps } from "./types.ts";

const drawToken = (token: CodeToken, index: number) => <Token key={index} {...token} />;

export function CodeBlock({
  wrap = false,
  code,
  language,
  fileName,
  lineNumbers,
  startLine,
  markedLines,
  foldAfter,
  expanded,
  defaultExpanded,
  onExpandedChange,
  copyLabel,
  copiedLabel,
  highlight = highlightCode,
  className,
  ...rest
}: CodeBlockProps) {
  const { t } = useMessages(codeBlockMessages);
  const { status, copy } = useCopy(code, copiedLabel ?? t("codeBlock.copied"));
  const tokens = useMemo(
    () => (highlight && language && highlight(code, language)) || [{ text: code, kind: null }],
    [code, language, highlight],
  );
  const lines = useLines<CodeToken>(
    {
      lineNumbers,
      startLine,
      markedLines,
      foldAfter,
      expanded,
      defaultExpanded,
      onExpandedChange,
    },
    tokens,
  );
  return (
    <figure
      {...rest}
      className={classes("culmen-code-block", className)}
      data-wrap={wrap ? "" : undefined}
      data-line-numbers={lineNumbers ? "" : undefined}
    >
      <figcaption className="culmen-code-block__header">
        {fileName && <span className="culmen-code-block__file">{fileName}</span>}
        <span className="culmen-code-block__language">{language}</span>
        <IconButton
          className="culmen-code-block__copy"
          icon={status ? copiedIcon : copyIcon}
          aria-label={copyLabel ?? t("codeBlock.copy")}
          size="sm"
          onClick={copy}
        />
      </figcaption>
      <pre className="culmen-code-block__pre" tabIndex={0}>
        <code className="culmen-code-block__code" style={lines.digits}>
          {lines.isSplit ? <LineList lines={lines} draw={drawToken} /> : tokens.map(drawToken)}
        </code>
      </pre>
      <FoldButton lines={lines}>
        {lines.expanded ? t("codeBlock.showLess") : t("codeBlock.showAll", { count: lines.total })}
      </FoldButton>
      <span className="culmen-code-block__status" role="status" ref={speakQuietly}>
        {status}
      </span>
    </figure>
  );
}
