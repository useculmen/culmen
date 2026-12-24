"use client";

import {
  memo,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type ReactNode,
} from "react";
import { classes } from "../classes.ts";
import { mergeRefs } from "../refs.ts";
import { createListView, type Rows } from "./list-view.ts";
import type { VirtualListProps } from "./types.ts";

interface ContentProps<T> {
  item: T;
  children: (item: T) => ReactNode;
}

function RowContent<T>({ item, children }: ContentProps<T>) {
  return children(item);
}

const Content = memo(RowContent) as typeof RowContent;

interface RowProps<T> extends ContentProps<T> {
  id: string;
  position: number;
  count: number;
  skip: number;
  observe: (element: HTMLElement, id: string) => () => void;
  keep: (change: (kept: string | undefined) => string | undefined) => void;
}

function ListRow<T>({ id, item, position, count, skip, observe, keep, children }: RowProps<T>) {
  const element = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => observe(element.current!, id), [observe, id]);
  return (
    <div
      ref={element}
      className="culmen-virtual-list__item"
      role="listitem"
      aria-posinset={position}
      aria-setsize={count}
      style={
        skip > 0 ? ({ "--culmen-virtual-list-skip": `${skip}px` } as CSSProperties) : undefined
      }
      onFocus={({ currentTarget, target }) => {
        if (currentTarget.contains(target)) keep(() => id);
      }}
      onBlur={({ currentTarget, relatedTarget }: FocusEvent<HTMLDivElement>) => {
        const next = relatedTarget ?? (currentTarget.getRootNode() as Document).activeElement;
        if (!currentTarget.contains(next)) keep((kept) => (kept === id ? undefined : kept));
      }}
    >
      <Content item={item}>{children}</Content>
    </div>
  );
}

const Row = memo(ListRow) as typeof ListRow;

const isSame = (before: readonly string[], after: readonly string[]) =>
  before === after ||
  (before.length === after.length && before.every((key, index) => key === after[index]));

export function VirtualList<T>({
  startAt = "start",
  items,
  itemKey,
  children,
  estimateSize = 40,
  overscan = 4,
  onStartReached,
  onEndReached,
  className,
  onKeyDown,
  ref,
  ...rest
}: VirtualListProps<T>) {
  const [, redraw] = useReducer((count: number) => count + 1, 0);
  const [kept, setKept] = useState<string>();
  const [list] = useState(() =>
    createListView({ estimateSize, startsAtEnd: startAt === "end", redraw }),
  );
  const viewport = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(viewport, ref), [ref]);

  const keys = useMemo(() => items.map(itemKey), [items, itemKey]);
  const [current, setCurrent] = useState<Rows>(() => list.rowsFor(keys));
  let rows = current;
  if (!isSame(rows.keys, keys)) {
    rows = list.rowsFor(keys);
    setCurrent(rows);
  }
  const { layout } = rows;
  const range = list.rangeOf(rows, overscan);
  const { start, end } = range;
  const total = layout.size();
  const visible = Array.from({ length: end - start }, (_, at) => start + at);
  const place = kept === undefined ? -1 : keys.indexOf(kept);
  if (place !== -1 && place < start) visible.unshift(place);
  if (place >= end) visible.push(place);

  useLayoutEffect(() => list.attach(viewport.current!), [list]);
  useLayoutEffect(() => list.show({ rows, range, overscan, onStartReached, onEndReached }));

  return (
    <div
      {...rest}
      ref={attach}
      className={classes("culmen-virtual-list", className)}
      role="list"
      tabIndex={0}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        const { altKey, ctrlKey, metaKey, shiftKey, key } = event;
        if (event.defaultPrevented || event.target !== event.currentTarget) return;
        if (altKey || ctrlKey || metaKey || shiftKey || (key !== "Home" && key !== "End")) return;
        event.preventDefault();
        list.jump(key);
      }}
    >
      <div
        className="culmen-virtual-list__content"
        role="presentation"
        style={
          total > 0 ? ({ "--culmen-virtual-list-size": `${total}px` } as CSSProperties) : undefined
        }
      >
        {visible.map((index, at) => (
          <Row
            key={keys[index]}
            id={keys[index]!}
            item={items[index]!}
            position={index + 1}
            count={keys.length}
            skip={layout.offsetOf(index) - layout.offsetOf(at === 0 ? 0 : visible[at - 1]! + 1)}
            observe={list.observe}
            keep={setKept}
          >
            {children}
          </Row>
        ))}
      </div>
    </div>
  );
}
