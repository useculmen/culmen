import { changedBy, keepEqual, type ChangeDetails } from "@culmen/core";
import {
  a2uiMediaUrl,
  runA2uiAction,
  type A2uiMediaKind,
  type A2uiNode,
  type A2uiValue,
} from "@culmen/core/adapters/a2ui";
import { changeFrom } from "@culmen/core/controls";
import type { SyntheticEvent } from "react";
import type { A2uiRenderer, A2uiRendererProps, SurfaceProps } from "./types.ts";

export type App = Pick<
  SurfaceProps,
  "surface" | "catalogs" | "onDataChange" | "onMessage" | "media"
>;

export interface Shown {
  readonly node: A2uiNode;
  readonly Renderer: A2uiRenderer | undefined;
  readonly media: A2uiRendererProps["media"];
}

export interface Holder {
  readonly subscribe: (redraw: () => void) => () => void;
  readonly list: (name: string) => readonly Cell[];
}

export interface Cell extends Holder {
  readonly key: string;
  readonly shown: () => Shown;
  readonly follow: (node: A2uiNode) => void;
  readonly write: (prop: string, value: A2uiValue, details: ChangeDetails) => void;
  readonly press: (event?: Event | SyntheticEvent) => void;
}

export interface Tree extends Holder {
  readonly show: (app: App, root: A2uiNode | null) => void;
}

type Lists = Readonly<Record<string, readonly Cell[]>>;

const none: readonly Cell[] = [];

const isSame = <T extends object>(last: T, next: T) => {
  const names = Object.keys(next) as (keyof T)[];
  return (
    names.length === Object.keys(last).length &&
    names.every((name) => Object.is(last[name], next[name]))
  );
};

const nodesOf = ({ child, children, slots }: A2uiNode): [string, readonly A2uiNode[]][] => [
  ["child", child ? [child] : []],
  ["children", children],
  ...Object.entries(slots).map(([name, nodes]): [string, readonly A2uiNode[]] => [
    `slots/${name}`,
    nodes,
  ]),
];

const followList = (
  last: readonly Cell[],
  nodes: readonly A2uiNode[],
  create: (key: string, node: A2uiNode) => Cell,
) => {
  const known = new Map(last.map((cell) => [cell.key, cell]));
  const seen = new Map<string, number>();
  const next = nodes.map((node) => {
    const name = `${node.id}@${node.scope}`;
    const times = seen.get(name) ?? 0;
    seen.set(name, times + 1);
    const key = `${times}/${name}`;
    const cell = known.get(key);
    cell?.follow(node);
    return cell ?? create(key, node);
  });
  return isSame(last, next) ? last : next;
};

const rendererOf = ({ catalogs }: App, { catalogId, component }: A2uiNode) => {
  const components = catalogs[catalogId ?? ""]?.components ?? {};
  return Object.hasOwn(components, component) ? components[component] : undefined;
};

export const createTree = (first: App, firstRoot: A2uiNode | null, Pending: A2uiRenderer): Tree => {
  let app = first;
  let shownRoot = firstRoot;
  let roots = none;
  const redraws = new Set<() => void>();
  const subscribe = (redraw: () => void) => {
    redraws.add(redraw);
    return () => {
      redraws.delete(redraw);
    };
  };

  const createCell = (key: string, start: A2uiNode): Cell => {
    const asked = new Map<string, { url: unknown; kind: A2uiMediaKind; answer?: string }>();
    const createMedia = () => (url: unknown, kind: A2uiMediaKind) => {
      const answer = a2uiMediaUrl(url, kind, app.media);
      asked.set(`${kind} ${String(url)}`, { url, kind, ...(answer !== undefined && { answer }) });
      return answer;
    };
    let policy = app.media;
    let lists: Lists = {};
    let own: Partial<A2uiNode> = {};
    let shown: Shown = { node: start, Renderer: undefined, media: createMedia() };

    const follow = (node: A2uiNode) => {
      const { child, children, slots, ...rest } = node;
      const kept = keepEqual(own, rest);
      const cells: Lists = Object.fromEntries(
        nodesOf(node).map(([name, nodes]) => [
          name,
          followList(lists[name] ?? none, nodes, createCell),
        ]),
      );
      const isKept = kept === own && isSame(lists, cells);
      const isAllowedAlike =
        policy === app.media ||
        [...asked.values()].every(
          ({ url, kind, answer }) => a2uiMediaUrl(url, kind, app.media) === answer,
        );
      policy = app.media;
      own = kept;
      if (!isKept) lists = cells;
      const next: Shown = {
        node: isKept ? shown.node : { ...kept, child, children, slots },
        Renderer: node.pending ? Pending : rendererOf(app, node),
        media: isAllowedAlike ? shown.media : createMedia(),
      };
      if (!isSame(shown, next)) shown = next;
    };
    follow(start);

    return {
      key,
      subscribe,
      follow,
      shown: () => shown,
      list: (name) => lists[name] ?? none,
      write: (prop, value, details) => {
        const path = shown.node.bindings[prop];
        if (path !== undefined) app.onDataChange?.(path, value, details);
      },
      press: (event) => {
        const details = changeFrom(
          "press",
          event && "nativeEvent" in event ? event.nativeEvent : event,
        );
        const message = runA2uiAction(app.surface, shown.node, {
          logics: app.catalogs,
          byPerson: changedBy(details) === "person",
        });
        if (message instanceof Promise)
          void message.then((late) => late && app.onMessage?.(late, details));
        else if (message) app.onMessage?.(message, details);
      },
    };
  };

  const followRoot = () => {
    roots = followList(roots, shownRoot ? [shownRoot] : [], createCell);
  };
  followRoot();

  return {
    subscribe,
    list: () => roots,
    show: (next, root) => {
      const isKept =
        root === shownRoot && next.catalogs === app.catalogs && next.media === app.media;
      app = next;
      if (isKept) return;
      shownRoot = root;
      followRoot();
      for (const redraw of redraws) redraw();
    },
  };
};
