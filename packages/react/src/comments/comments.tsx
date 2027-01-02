"use client";

import { commentsMessages } from "@culmen/core";
import {
  memo,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import { sameProps } from "../use-kept.ts";
import { mergeRefs } from "../refs.ts";
import { SegmentedControl } from "../segmented-control/segmented-control.tsx";
import { Card } from "./card.tsx";
import { GivenChildren, GivenMention } from "./given.ts";
import { createPanel, type PanelView } from "./panel.ts";
import type { CommentsProps, CommentsView } from "./types.ts";

const SteadyCard = memo(Card, sameProps);
const SteadySegmentedControl = memo(SegmentedControl, sameProps);

export function Comments({
  threads,
  places,
  newThread,
  current: givenCurrent,
  defaultCurrent = null,
  onCurrentChange,
  view: givenView,
  defaultView = "open",
  onViewChange,
  mentions,
  submitShortcut,
  mention,
  children,
  onAdd,
  onDiscard,
  onEdit,
  onDelete,
  onReact,
  onResolve,
  onReopen,
  className,
  ref,
  "aria-label": label,
  ...rest
}: CommentsProps) {
  const { t } = useMessages(commentsMessages);
  const [ownCurrent, setOwnCurrent] = useState(defaultCurrent);
  const [ownView, setOwnView] = useState<CommentsView>(defaultView);
  const [begun, setBegun] = useState<string>();
  const root = useRef<HTMLElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);

  const writing =
    newThread && !threads.some(({ id }) => id === newThread.id) ? newThread : undefined;
  if (writing?.id !== begun) {
    setBegun(writing?.id);
    if (writing) setOwnView("open");
  }

  const view = givenView ?? ownView;
  const isResolved = view === "resolved";
  const current = givenCurrent === undefined ? ownCurrent : givenCurrent;
  const shown = writing?.id ?? current;
  const listed = threads.filter((thread) => Boolean(thread.resolved) === isResolved);
  const given = listed.map(({ id }) => id);
  if (writing && !isResolved) given.push(writing.id);

  const options: Omit<PanelView, "ids"> = {
    threads,
    newThread: writing,
    places,
    mentions,
    current,
    shown,
    given,
    onAdd,
    onCurrentChange,
    onDelete,
    onDiscard,
    onEdit,
    onReact,
    onReopen,
    onResolve,
    onViewChange,
    keepCurrent: setOwnCurrent,
    keepView: setOwnView,
    t,
  };
  const [panel] = useState(() => createPanel({ ...options, ids: given }));
  const order = useSyncExternalStore(panel.subscribe, panel.order, panel.order);
  const rank = new Map(order.map((id, index) => [id, index]));
  const rankOf = (id: string) => rank.get(id) ?? order.length;
  const ids = places ? given.toSorted((a, b) => rankOf(a) - rankOf(b)) : given;

  useLayoutEffect(() => panel.start(root.current!, list.current!), [panel]);
  useLayoutEffect(() => panel.update({ ...options, ids }));
  useEffect(() => panel.watch(places), [panel, places]);
  useEffect(() => panel.focusNew(writing?.id), [panel, writing?.id]);

  const extra = useMemo(() => (children ? { threads, draw: children } : null), [threads, children]);
  const offers = {
    reply: onAdd !== undefined,
    edit: onEdit !== undefined,
    delete: onDelete !== undefined,
    react: onReact !== undefined,
    resolve: onResolve !== undefined,
    reopen: onReopen !== undefined,
  };
  const resolvedCount = threads.filter((thread) => thread.resolved).length;

  return (
    <section
      {...rest}
      ref={attach}
      className={classes("culmen-comments", className)}
      aria-label={label ?? t("comments.label")}
    >
      <SteadySegmentedControl
        className="culmen-comments__view"
        size="sm"
        label={t("comments.show")}
        labelHidden
        items={[
          {
            value: "open",
            label: t("comments.open", { count: threads.length - resolvedCount }),
          },
          { value: "resolved", label: t("comments.resolved", { count: resolvedCount }) },
        ]}
        value={view}
        onValueChange={panel.changeView}
      />
      {given.length === 0 && (
        <p className="culmen-comments__empty">
          {t(isResolved ? "comments.emptyResolved" : "comments.empty")}
        </p>
      )}
      <GivenMention value={mention}>
        <GivenChildren value={extra}>
          <ol
            className="culmen-comments__list"
            ref={list}
            tabIndex={-1}
            onBlur={(event) => {
              if (event.currentTarget.contains(event.target)) panel.leave(event.target);
            }}
          >
            {ids.map((id) => (
              <SteadyCard
                key={id}
                panel={panel}
                id={id}
                about={id === writing?.id ? writing.about : undefined}
                thread={listed.find((thread) => thread.id === id)}
                isShown={id === shown}
                offers={offers}
                mentions={typeof mentions === "function" ? panel.findMentions : mentions}
                submitShortcut={submitShortcut}
              />
            ))}
          </ol>
        </GivenChildren>
      </GivenMention>
    </section>
  );
}
