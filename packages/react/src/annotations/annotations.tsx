"use client";

import {
  annotationsMessages,
  markedPassages,
  placeAnnotations,
  pressedPassage,
  scrollToPassage,
  selectPassageByKey,
  type Annotation,
  type AnnotationDrafts,
  type Passage,
} from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { commentIcon } from "@culmen/icons";
import {
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
} from "react";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import { useDrafts, useThreadHandlers } from "./drafts.ts";
import { useKept } from "../use-kept.ts";
import { createStage, type Stage } from "./stage.ts";
import { Threads } from "./threads.tsx";
import type { AnnotationsCurrentReason, AnnotationsProps } from "./types.ts";

const isSamePassage = (target: Partial<Passage>, about: Partial<Passage>) =>
  target.start === about.start && target.end === about.end;

const quoteOf = ({ quote }: Partial<Passage>) => quote;

const keepSelection = (event: MouseEvent) => event.preventDefault();

function Marks({
  stage,
  drafts,
  items,
  found,
  current,
}: {
  stage: Stage;
  drafts: AnnotationDrafts;
  items: readonly Annotation[];
  found: ReadonlyMap<string, Passage | null>;
  current: string | null;
}) {
  const text = useSyncExternalStore(stage.subscribe, stage.text, stage.text);
  const marks = useSyncExternalStore(stage.subscribe, stage.marks, stage.marks);
  const places = useSyncExternalStore(drafts.subscribe, drafts.places, drafts.places);
  const passages = useMemo(
    () => markedPassages(text, items, found, current, places),
    [text, items, found, current, places],
  );
  useLayoutEffect(() => stage.mark(passages), [stage, passages]);
  return (
    <div className="culmen-annotations__marks" aria-hidden="true">
      {marks
        .flatMap(({ id, boxes }) => boxes.map((box) => ({ id, box })))
        .map(({ id, box }, index) => (
          <span
            key={index}
            className="culmen-annotations__mark"
            data-current={id === undefined || id === current ? "" : undefined}
            style={{ left: box.x, top: box.y, width: box.width, height: box.height }}
          />
        ))}
    </div>
  );
}

interface CommentButtonProps {
  stage: Stage;
  onComment: () => void;
}

const useIsPicked = (stage: Stage) =>
  useSyncExternalStore(stage.subscribe, stage.isPicked, stage.isPicked);

function SelectionControl({ stage, onComment }: CommentButtonProps) {
  const { t } = useMessages(annotationsMessages);
  const { attachControl } = stage;
  if (!useIsPicked(stage)) return null;
  return (
    <div className="culmen-annotations__control" ref={attachControl}>
      <Button size="sm" startIcon={commentIcon} onMouseDown={keepSelection} onClick={onComment}>
        {t("annotations.comment")}
      </Button>
    </div>
  );
}

function HeaderButton({ stage, onComment }: CommentButtonProps) {
  const { t } = useMessages(annotationsMessages);
  const isPicked = useIsPicked(stage);
  return (
    <Button variant="outline" size="sm" onMouseDown={keepSelection} onClick={onComment}>
      {t(isPicked ? "annotations.commentOnSelection" : "annotations.commentOnAll")}
    </Button>
  );
}

function NoComments({ drafts }: { drafts: AnnotationDrafts }) {
  const { t } = useMessages(annotationsMessages);
  const places = useSyncExternalStore(drafts.subscribe, drafts.places, drafts.places);
  return (
    places.length === 0 && <p className="culmen-annotations__empty">{t("annotations.empty")}</p>
  );
}

export function Annotations({
  items: givenItems,
  children,
  current: given,
  defaultCurrent = null,
  onCurrentChange,
  onAdd,
  onResolve,
  onReopen,
  className,
  ...rest
}: AnnotationsProps) {
  const { t } = useMessages(annotationsMessages);
  const hintId = useId();
  const items = useKept(givenItems);
  const [own, setOwn] = useState(defaultCurrent);
  const current = given === undefined ? own : given;
  const [stage] = useState(createStage);
  const text = useSyncExternalStore(stage.subscribe, stage.text, stage.text);
  const placed = useMemo(() => placeAnnotations(items, text), [items, text]);
  const drafts = useDrafts<Partial<Passage>>(items, isSamePassage);
  const handlers = useThreadHandlers({ onAdd, onResolve, onReopen });
  const origin = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const header = useRef<HTMLDivElement>(null);
  const canAdd = onAdd !== undefined;
  const canPick = useRef(canAdd);

  const show = (next: string, reason: AnnotationsCurrentReason, event: MouseEvent) => {
    if (next !== current) {
      const details = changeFrom(reason, event.nativeEvent);
      onCurrentChange?.(next, details);
      if (details.canceled) return;
      setOwn(next);
    }
    const passage = placed.found.get(next);
    if (reason === "item-press" && passage) scrollToPassage(content.current!, passage);
    if (reason === "passage-press")
      queueMicrotask(() =>
        panel.current?.querySelector("[data-current]")?.scrollIntoView({ block: "nearest" }),
      );
  };
  const latestShow = useRef(show);
  useLayoutEffect(() => {
    latestShow.current = show;
    canPick.current = canAdd;
  });
  const showFromItem = useCallback(
    (id: string, event: MouseEvent) => latestShow.current(id, "item-press", event),
    [],
  );

  useLayoutEffect(
    () =>
      stage.attach({
        content: content.current!,
        origin: origin.current!,
        header: header.current!,
        canPick: () => canPick.current,
      }),
    [stage],
  );

  const comment = (passage: Passage | null, opener: HTMLElement | null) => {
    stage.release();
    drafts.open(passage ?? {}, opener);
  };
  const commentOnPicked = () => comment(stage.picked(), header.current!.querySelector("button"));

  return (
    <div {...rest} className={classes("culmen-annotations", className)}>
      <div className="culmen-annotations__layout">
        <div className="culmen-annotations__stage" ref={origin}>
          <div
            className="culmen-annotations__content"
            ref={content}
            role="group"
            aria-label={t("annotations.content")}
            aria-describedby={canAdd ? hintId : undefined}
            tabIndex={canAdd ? 0 : undefined}
            onClick={(event) => {
              if (!event.currentTarget.contains(event.target as Node)) return;
              const mark = pressedPassage(
                event.nativeEvent,
                origin.current!,
                stage.marks().filter(({ id }) => id !== undefined),
              );
              if (mark) show(mark.id!, "passage-press", event);
            }}
            onKeyDown={(event) => {
              if (canAdd)
                selectPassageByKey(content.current!, event.nativeEvent, (passage) =>
                  comment(passage, content.current),
                );
            }}
          >
            {children}
          </div>
          <Marks
            stage={stage}
            drafts={drafts}
            items={items}
            found={placed.found}
            current={current}
          />
          {canAdd && (
            <>
              <p className="culmen-annotations__hint" id={hintId}>
                {t("annotations.hint")}
              </p>
              <SelectionControl stage={stage} onComment={commentOnPicked} />
            </>
          )}
        </div>
        <section
          className="culmen-annotations__panel"
          ref={panel}
          aria-label={t("annotations.label")}
        >
          <div className="culmen-annotations__header" ref={header}>
            <p className="culmen-annotations__title">{t("annotations.label")}</p>
            {canAdd && <HeaderButton stage={stage} onComment={commentOnPicked} />}
          </div>
          {items.length === 0 && <NoComments drafts={drafts} />}
          <Threads
            items={placed.items}
            drafts={drafts}
            handlers={handlers}
            quoteOf={quoteOf}
            current={current}
            onShow={showFromItem}
          />
        </section>
      </div>
    </div>
  );
}
