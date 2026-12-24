"use client";

import { announceNews, createChange, type ChangeDetails } from "@culmen/core";
import { resolveA2uiSurface, type A2uiValue } from "@culmen/core/adapters/a2ui";
import type { A2uiRendererMessage } from "@culmen/core/adapters/a2ui-messages";
import {
  memo,
  Suspense,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { classes } from "../classes.ts";
import { Skeleton } from "../skeleton/skeleton.tsx";
import { Guard } from "./guard.tsx";
import { number } from "./node.ts";
import { createTree, type App, type Cell, type Holder, type Shown } from "./tree.ts";
import type { SurfaceProps } from "./types.ts";

const noErrors: readonly string[] = [];

const Pending = () => <Skeleton className="culmen-a2ui-surface__pending" shape="text" />;

const Nodes = memo(function Nodes({ holder, name }: { holder: Holder; name: string }) {
  const read = () => holder.list(name);
  const cells = useSyncExternalStore(holder.subscribe, read, read);
  return (
    <>
      {cells.map((cell) => (
        <Item key={cell.key} cell={cell} />
      ))}
    </>
  );
});

const Item = memo(function Item({ cell }: { cell: Cell }) {
  const shown = useSyncExternalStore(cell.subscribe, cell.shown, cell.shown);
  const { node } = shown;
  const region = useRef<HTMLDivElement>(null);
  const weight = number(node.props["weight"], 0);
  const { live, hidden } = node.accessibility;
  const wraps = Object.hasOwn(node.props, "weight") || live !== undefined || hidden !== undefined;
  useLayoutEffect(() => {
    if (!region.current || !live || live === "off") return;
    return announceNews(region.current, live === "assertive" ? "quiet" : "brief");
  }, [live]);
  if (!wraps) return <View cell={cell} shown={shown} />;
  return (
    <div
      ref={region}
      className="culmen-a2ui-surface__item"
      style={weight > 0 ? { flex: `${weight} 1 0` } : undefined}
      aria-live={live}
      aria-hidden={hidden ? "true" : undefined}
    >
      <View cell={cell} shown={shown} />
    </div>
  );
});

const slotOf = (cell: Cell) => (name: string) => <Nodes holder={cell} name={`slots/${name}`} />;

function View({ cell, shown: { node, Renderer, media } }: { cell: Cell; shown: Shown }) {
  const [isTouched, setTouched] = useState(false);
  const { child, children, given } = useMemo(
    () => ({
      child: <Nodes holder={cell} name="child" />,
      children: <Nodes holder={cell} name="children" />,
      given: {
        slot: slotOf(cell),
        setValue: (prop: string, value: A2uiValue, details: ChangeDetails) => {
          cell.write(prop, value, details);
          if (!details.canceled) setTouched(true);
        },
        dispatch: cell.press,
      },
    }),
    [cell],
  );
  const errors = isTouched && node.errors.length > 0 ? node.errors : noErrors;
  const drawn = useMemo(
    () =>
      Renderer && (
        <Renderer {...given} node={node} child={child} media={media} errors={errors}>
          {children}
        </Renderer>
      ),
    [Renderer, given, node, child, media, errors, children],
  );
  return (
    <Guard>
      <Suspense fallback={<Pending />}>{drawn}</Suspense>
    </Guard>
  );
}

export function Surface({
  surface,
  catalogs,
  onDataChange,
  onMessage,
  agentFunctions = false,
  media,
  streaming = false,
  className,
  ...rest
}: SurfaceProps) {
  const view = useMemo(
    () => resolveA2uiSurface(surface, catalogs, streaming),
    [surface, catalogs, streaming],
  );
  const app: App = { surface, catalogs, onDataChange, onMessage, media };
  const [tree] = useState(() => createTree(app, view.root, Pending));
  useLayoutEffect(() => tree.show(app, view.root));

  const requests = useMemo(
    (): readonly A2uiRendererMessage[] =>
      agentFunctions
        ? [...view.calls, ...view.errors.map((error) => ({ version: "1.0", error }) as const)]
        : [],
    [view, agentFunctions],
  );
  const sent = useRef<ReadonlySet<string>>(new Set());
  const send = useEffectEvent((message: A2uiRendererMessage) =>
    onMessage?.(message, createChange("evaluate")),
  );
  useEffect(() => {
    const before = sent.current;
    sent.current = new Set(requests.map((message) => JSON.stringify(message)));
    for (const message of requests) if (!before.has(JSON.stringify(message))) send(message);
  }, [requests]);

  return (
    <div
      {...rest}
      className={classes("culmen-a2ui-surface", className)}
      data-surface-id={surface.id}
      data-streaming={streaming ? "" : undefined}
      aria-busy={streaming ? "true" : undefined}
    >
      <Nodes holder={tree} name="root" />
    </div>
  );
}
