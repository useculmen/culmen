"use client";

import { codeBlockMessages, highlightCode, type CodeToken } from "@culmen/core";
import { useMemo, useRef, useState } from "react";
import { classes } from "../classes.ts";
import { CopyControl } from "../copy-control.tsx";
import { useMessages } from "../locale/locale.tsx";
import { useSpeaker } from "../speak.ts";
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
  const [status, setStatus] = useState("");
  const isRefused = useRef(false);
  const speaker = useSpeaker<HTMLSpanElement>(() => ({
    level: "quiet",
    priority: isRefused.current ? "now" : "next",
  }));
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
        <CopyControl
          className="culmen-code-block__copy"
          value={code}
          label={copyLabel ?? t("codeBlock.copy")}
          copiedLabel={copiedLabel ?? t("codeBlock.copied")}
          size="sm"
          isStreamed
          onStatus={(text, refused) => {
            isRefused.current = refused;
            setStatus(text);
          }}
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
      <span className="culmen-code-block__status" role="status" ref={speaker}>
        {status}
      </span>
    </figure>
  );
}
