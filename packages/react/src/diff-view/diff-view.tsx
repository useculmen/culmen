"use client";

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
} from "@culmen/core";
import type { StagedChange } from "@culmen/core/engines/operate";
import { changeFrom } from "@culmen/core/controls";
import { Fragment, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import { speakQuietly } from "../speak.ts";
import { DiffLines } from "./diff-lines.tsx";
import type { DiffViewProps } from "./types.ts";

const noChanges: readonly StagedChange[] = [];

function useKeptFocus<E extends HTMLElement>() {
  const part = useRef<E>(null);
  useLayoutEffect(() => {
    const element = part.current!;
    const pre = element.closest("pre")!;
    return () => {
      if (element.contains(document.activeElement)) pre.focus({ preventScroll: true });
    };
  }, []);
  return part;
}

const useProblem = () => {
  const { t } = useMessages(diffViewMessages);
  return ({ problem }: StagedChange) =>
    problem?.status === "rejected" ? problem.message : t("diffView.conflict");
};

function ChangeBar({
  change,
  line,
  onKeep,
  onUndo,
}: { change: StagedChange; line: number } & Pick<DiffViewProps, "onKeep" | "onUndo">) {
  const { t } = useMessages(diffViewMessages);
  const bar = useKeptFocus<HTMLSpanElement>();
  const problemOf = useProblem();
  const state = hunkState(change);
  const name = t("diffView.change", { label: change.label, line });
  const isSettled = (status: StagedChange["status"]) => change.saving || change.status === status;
  return (
    <span
      ref={bar}
      className="culmen-diff-view__change"
      role="group"
      aria-label={name}
      data-state={state}
    >
      <span className="culmen-diff-view__change-label">{change.label}</span>
      <span className="culmen-diff-view__change-state">{t(`diffView.${state}`)}</span>
      {state === "problem" && (
        <span className="culmen-diff-view__problem">{problemOf(change)}</span>
      )}
      <span className="culmen-diff-view__actions">
        {onKeep && (
          <Button
            className="culmen-diff-view__keep"
            variant="outline"
            size="sm"
            aria-label={t("diffView.keepChange", { change: name })}
            aria-disabled={isSettled("kept") ? "true" : undefined}
            onClick={(event) => {
              if (!isSettled("kept"))
                onKeep([change.id], changeFrom("keep-press", event.nativeEvent));
            }}
          >
            {t("diffView.keep")}
          </Button>
        )}
        {onUndo && (
          <Button
            className="culmen-diff-view__undo"
            variant="ghost"
            size="sm"
            aria-label={t("diffView.undoChange", { change: name })}
            aria-disabled={isSettled("undone") ? "true" : undefined}
            onClick={(event) => {
              if (!isSettled("undone"))
                onUndo([change.id], changeFrom("undo-press", event.nativeEvent));
            }}
          >
            {t("diffView.undo")}
          </Button>
        )}
      </span>
    </span>
  );
}

function Fold({
  isOpen,
  label,
  onToggle,
}: {
  isOpen: boolean;
  label: string;
  onToggle: (event: Event) => void;
}) {
  const toggle = useKeptFocus<HTMLButtonElement>();
  return (
    <button
      ref={toggle}
      className="culmen-diff-view__fold"
      type="button"
      aria-expanded={isOpen}
      onClick={(event) => onToggle(event.nativeEvent)}
    >
      <span className="culmen-diff-view__fold-label">{label}</span>
    </button>
  );
}

export function DiffView({
  layout = "unified",
  words = false,
  fold = false,
  patch,
  fileName,
  language,
  highlight = highlightCode,
  oldText,
  newText,
  changes: given,
  onKeep,
  onUndo,
  openFolds: givenOpen,
  defaultOpenFolds = [],
  onOpenFoldsChange,
  className,
  ...rest
}: DiffViewProps) {
  const { t } = useMessages(diffViewMessages);
  const problemOf = useProblem();
  const [ownOpen, setOwnOpen] = useState(defaultOpenFolds);
  const openFolds = givenOpen ?? ownOpen;
  const diff = useMemo(
    () => diffSections(patch, { fold, oldText, newText }),
    [patch, fold, oldText, newText],
  );
  const parts = useMemo(
    () =>
      diffParts(diff, {
        highlight,
        language: language ?? (fileName ? languageOf(fileName) : null),
        words,
      }),
    [diff, highlight, language, fileName, words],
  );
  const changes = useMemo(() => changesIn(given ?? noChanges, fileName), [given, fileName]);
  const [heard, setHeard] = useState(() => ({ changes, news: hunkNews(undefined, changes) }));
  if (heard.changes !== changes) setHeard({ changes, news: hunkNews(heard.news, changes) });

  const toggleFold = (start: number, event: Event) => {
    const next = openFolds.includes(start)
      ? openFolds.filter((other) => other !== start)
      : [...openFolds, start];
    const details = changeFrom("trigger-press", event);
    onOpenFoldsChange?.(next, details);
    if (givenOpen === undefined && !details.canceled) setOwnOpen(next);
  };

  return (
    <figure {...rest} className={classes("culmen-diff-view", className)} data-layout={layout}>
      <figcaption className="culmen-diff-view__header">
        {fileName && (
          <span className="culmen-diff-view__file" translate="no">
            {fileName}
          </span>
        )}
        <span className="culmen-diff-view__stats">
          <span className="culmen-diff-view__added">+{diff.additions}</span>
          <span className="culmen-diff-view__removed">−{diff.deletions}</span>
        </span>
      </figcaption>
      <pre className="culmen-diff-view__pre" tabIndex={0}>
        <code className="culmen-diff-view__code">
          {diff.sections.map((section) => {
            const change = hunkChange(changes, section.key);
            return (
              <Fragment key={section.key}>
                {section.header && (
                  <span className="culmen-diff-view__line" data-kind="hunk">
                    <span className="culmen-diff-view__number" aria-hidden="true" />
                    <span className="culmen-diff-view__number" aria-hidden="true" />
                    <span className="culmen-diff-view__marker" />
                    <span className="culmen-diff-view__text">{section.header.text}</span>
                  </span>
                )}
                {change && (
                  <ChangeBar change={change} line={section.line} onKeep={onKeep} onUndo={onUndo} />
                )}
                {section.blocks.map((block, index) => {
                  const isFold = block.kind === "fold";
                  const isOpen = isFold && openFolds.includes(block.start);
                  return (
                    <Fragment key={isFold ? `fold ${block.start}` : index}>
                      {isFold && (
                        <Fold
                          isOpen={isOpen}
                          label={t("diffView.unchanged", {
                            count: block.lines.length,
                            start: block.start,
                            end: block.end,
                          })}
                          onToggle={(event) => toggleFold(block.start, event)}
                        />
                      )}
                      {(!isFold || isOpen) && (
                        <DiffLines lines={block.lines} layout={layout} parts={parts} />
                      )}
                    </Fragment>
                  );
                })}
              </Fragment>
            );
          })}
        </code>
      </pre>
      {given && (
        <span className="culmen-diff-view__status" role="status" ref={speakQuietly}>
          {heard.news.results
            .map(([state, found]) =>
              found.length > 1
                ? t("diffView.results", { count: found.length, result: t(`diffView.${state}`) })
                : t("diffView.result", {
                    label: found[0]!.label,
                    result: state === "problem" ? problemOf(found[0]!) : t(`diffView.${state}`),
                  }),
            )
            .join(". ")}
        </span>
      )}
    </figure>
  );
}
