"use client";

import {
  commentLayerMessages,
  createCommentLayer,
  markTargets,
  shownThread,
  type CommentLayer as Layer,
  type CommentLayerThread,
  type CommentMark,
  type CommentTarget,
} from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Avatar } from "../avatar/index.ts";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import { mergeRefs } from "../refs.ts";
import { sameProps, useKeptCallback } from "../use-kept.ts";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";
import type { CommentLayerPickingReason, CommentLayerProps } from "./types.ts";

const Mark = memo(function Mark({
  layer,
  mark: { target, threads, isCurrent },
  shown,
  onShow,
}: {
  layer: Layer;
  mark: CommentMark;
  shown: string | null;
  onShow: (id: string, event: Event) => void;
}) {
  const { t } = useMessages(commentLayerMessages);
  const attach = useCallback(
    (element: HTMLElement | null) => (element ? layer.attach(target.id, element) : undefined),
    [layer, target.id],
  );
  return (
    <div
      className="culmen-comment-layer__mark"
      ref={attach}
      data-current={isCurrent ? "" : undefined}
    >
      {threads.map(({ id, unread, comments: [first] }: CommentLayerThread) => (
        <button
          key={id}
          className="culmen-comment-layer__pin"
          type="button"
          aria-pressed={id === shown}
          onClick={(event) => onShow(id, event.nativeEvent)}
        >
          <Avatar size="sm" aria-hidden="true" name={first?.author ?? ""} src={first?.avatar} />
          <VisuallyHidden>
            {t(unread ? "commentLayer.unread" : "commentLayer.thread", {
              author: first?.author ?? "",
              label: target.label,
            })}
          </VisuallyHidden>
          {unread && <span className="culmen-comment-layer__unread" />}
        </button>
      ))}
    </div>
  );
}, sameProps);

const Pick = memo(function Pick({
  layer,
  target,
  onPick,
}: {
  layer: Layer;
  target: CommentTarget;
  onPick: (target: CommentTarget, event: Event) => void;
}) {
  const { t } = useMessages(commentLayerMessages);
  const attach = useCallback(
    (element: HTMLElement | null) => (element ? layer.attach(target.id, element) : undefined),
    [layer, target.id],
  );
  return (
    <button
      className="culmen-comment-layer__pick"
      type="button"
      ref={attach}
      aria-label={t("commentLayer.commentOn", { label: target.label })}
      onFocus={(event) => layer.enter(event.currentTarget)}
      onClick={(event) => onPick(target, event.nativeEvent)}
    >
      <span className="culmen-comment-layer__label">{target.label}</span>
    </button>
  );
}, sameProps);

export function CommentLayer({
  threads,
  children,
  newThread,
  current: givenCurrent,
  defaultCurrent = null,
  onCurrentChange,
  picking: givenPicking,
  defaultPicking = false,
  onPickingChange,
  onPick,
  className,
  ref,
  ...rest
}: CommentLayerProps) {
  const { t } = useMessages(commentLayerMessages);
  const [ownCurrent, setOwnCurrent] = useState(defaultCurrent);
  const [ownPicking, setOwnPicking] = useState(defaultPicking);
  const [targets, setTargets] = useState<readonly CommentTarget[]>([]);
  const root = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const marks = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const current = givenCurrent === undefined ? ownCurrent : givenCurrent;
  const shown = shownThread(threads, current, newThread);
  const isPicking = givenPicking ?? ownPicking;

  const stopPicking = useKeptCallback((reason: CommentLayerPickingReason, event: Event) => {
    const details = changeFrom(reason, event);
    onPickingChange?.(false, details);
    if (!details.canceled) setOwnPicking(false);
  });

  const show = useKeptCallback((id: string, event: Event) => {
    const next = id === shown ? null : id;
    const details = changeFrom("item-press", event);
    onCurrentChange?.(next, details);
    if (!details.canceled) setOwnCurrent(next);
  });

  const pick = useKeptCallback((target: CommentTarget, event: Event) => {
    const details = changeFrom("item-press", event);
    onPick?.({ ...target }, details);
    if (!details.canceled) stopPicking("item-press", event);
  });

  const [layer] = useState(() =>
    createCommentLayer({
      onTargets: setTargets,
      onEscape: (event) => stopPicking("escape-key", event),
    }),
  );

  useLayoutEffect(
    () => layer.start({ root: root.current!, content: content.current!, marks: marks.current! }),
    [layer],
  );
  useLayoutEffect(() => layer.follow(isPicking), [layer, isPicking]);

  return (
    <div {...rest} ref={attach} className={classes("culmen-comment-layer", className)}>
      <div className="culmen-comment-layer__content" ref={content}>
        {children}
      </div>
      <div className="culmen-comment-layer__marks" ref={marks}>
        {markTargets(targets, threads, current, newThread).map((mark) => (
          <Mark key={mark.target.id} layer={layer} mark={mark} shown={shown} onShow={show} />
        ))}
      </div>
      {isPicking && (
        <div
          className="culmen-comment-layer__picks"
          role="toolbar"
          aria-label={t("commentLayer.pick")}
          onKeyDown={(event) => layer.move(event.nativeEvent)}
        >
          {targets.map((target) => (
            <Pick key={target.id} layer={layer} target={target} onPick={pick} />
          ))}
        </div>
      )}
    </div>
  );
}
