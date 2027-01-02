"use client";

import {
  followScroll,
  parseAnsi,
  scrollToEnd,
  terminalOutputMessages,
  type AnsiSegment,
} from "@culmen/core";
import { arrowDownIcon } from "@culmen/icons";
import { memo, useLayoutEffect, useMemo, useRef, useState } from "react";
import { classes } from "../classes.ts";
import { FoldButton, LineList, useLines } from "../code-block/lines.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { TerminalOutputProps } from "./types.ts";

const Segment = memo(function Segment({ text, color, bold, dim }: AnsiSegment) {
  if (!color && !bold && !dim) return text;
  return (
    <span data-color={color} data-bold={bold ? "" : undefined} data-dim={dim ? "" : undefined}>
      {text}
    </span>
  );
});

const drawSegment = (segment: AnsiSegment, index: number) => <Segment key={index} {...segment} />;

export function TerminalOutput({
  status = "done",
  wrap = false,
  follow = false,
  output,
  command,
  statusLabel,
  jumpLabel,
  lineNumbers,
  startLine,
  markedLines,
  foldAfter,
  expanded,
  defaultExpanded,
  onExpandedChange,
  className,
  ...rest
}: TerminalOutputProps) {
  const { t } = useMessages(terminalOutputMessages);
  const segments = useMemo(() => parseAnsi(output), [output]);
  const lines = useLines<AnsiSegment>(
    {
      lineNumbers,
      startLine,
      markedLines,
      foldAfter,
      expanded,
      defaultExpanded,
      onExpandedChange,
    },
    segments,
  );
  const [away, setAway] = useState(false);
  const viewport = useRef<HTMLPreElement>(null);
  const content = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (!follow) return;
    const stopFollowing = followScroll(
      viewport.current!,
      content.current!,
      (following) => setAway(!following),
      { appendOnly: true },
    );
    return () => {
      stopFollowing();
      setAway(false);
    };
  }, [follow]);
  return (
    <figure
      {...rest}
      className={classes("culmen-terminal-output", className)}
      data-status={status}
      data-wrap={wrap ? "" : undefined}
      data-line-numbers={lineNumbers ? "" : undefined}
      data-follow={follow ? "" : undefined}
    >
      <figcaption className="culmen-terminal-output__header">
        {command && (
          <span className="culmen-terminal-output__command" translate="no">
            {command}
          </span>
        )}
        <span className="culmen-terminal-output__status">
          {statusLabel ?? t(`terminalOutput.${status}`)}
        </span>
      </figcaption>
      <pre ref={viewport} className="culmen-terminal-output__pre" tabIndex={0}>
        <code ref={content} className="culmen-terminal-output__code" style={lines.digits}>
          {lines.isSplit ? (
            <LineList lines={lines} draw={drawSegment} />
          ) : (
            segments.map(drawSegment)
          )}
        </code>
      </pre>
      {follow && away && (
        <IconButton
          className="culmen-terminal-output__jump"
          icon={arrowDownIcon}
          aria-label={jumpLabel ?? t("terminalOutput.jump")}
          variant="outline"
          size="sm"
          onClick={() => {
            scrollToEnd(viewport.current!);
            viewport.current!.focus({ preventScroll: true });
          }}
        />
      )}
      <FoldButton lines={lines}>
        {lines.expanded
          ? t("terminalOutput.showLess")
          : t("terminalOutput.showAll", { count: lines.total })}
      </FoldButton>
    </figure>
  );
}
