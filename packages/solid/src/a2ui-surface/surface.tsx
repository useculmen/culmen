import { createEffect, createMemo, createSignal, For, omit, Show } from "solid-js";
import { dynamic, type JSX } from "@solidjs/web";
import {
  announceChanges,
  changedBy,
  createChange,
  readableText,
  type ChangeDetails,
} from "@culmen/core";
import {
  a2uiMediaUrl,
  resolveA2uiSurface,
  runA2uiAction,
  type A2uiCatalogLogic,
  type A2uiMediaKind,
  type A2uiMediaPolicy,
  type A2uiNode,
  type A2uiSurface as A2uiSurfaceModel,
  type A2uiValue,
} from "@culmen/core/adapters/a2ui";
import type { A2uiRendererMessage } from "@culmen/core/adapters/a2ui-messages";
import { changeFrom } from "../change.ts";
import { Skeleton } from "../skeleton/skeleton.tsx";

export interface A2uiRendererProps {
  node: A2uiNode;
  child: JSX.Element;
  children: JSX.Element;
  slot: (name: string) => JSX.Element;
  errors: readonly string[];
  setValue: (prop: string, value: A2uiValue, details: ChangeDetails) => void;
  dispatch: (event?: Event) => void;
  media: (url: unknown, kind: A2uiMediaKind) => string | undefined;
}

export type A2uiRenderer = (props: A2uiRendererProps) => JSX.Element;

export interface A2uiCatalog extends A2uiCatalogLogic {
  readonly components: Readonly<Record<string, A2uiRenderer>>;
}

export type A2uiCatalogs = Readonly<Record<string, A2uiCatalog>>;

const key = (node: A2uiNode) => `${node.id}@${node.scope}`;

export const number = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;

const Pending: A2uiRenderer = () => <Skeleton class="culmen-a2ui-surface__pending" shape="text" />;

export interface SurfaceProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
  surface: A2uiSurfaceModel;
  catalogs: A2uiCatalogs;
  onDataChange?: (path: string, value: A2uiValue, details: ChangeDetails) => void;
  onMessage?: (message: A2uiRendererMessage, details: ChangeDetails) => void;
  agentFunctions?: boolean;
  media?: A2uiMediaPolicy;
  streaming?: boolean;
}

interface Host {
  props: SurfaceProps;
  catalogs: () => A2uiCatalogs;
  send: (message: A2uiRendererMessage, details: ChangeDetails) => void;
}

function Nodes(nodes: { each: readonly A2uiNode[]; host: Host }) {
  return (
    <For each={nodes.each} keyed={key}>
      {(node) => <Item node={node()} host={nodes.host} />}
    </For>
  );
}

function Item(item: { node: A2uiNode; host: Host }) {
  const weight = () => number(item.node.props["weight"], 0);
  const live = createMemo(() => item.node.accessibility.live);
  let region: HTMLDivElement | undefined;
  createEffect(live, (politeness) => {
    if (!region || !politeness || politeness === "off") return;
    const read = () =>
      [...region!.childNodes]
        .map((node) => readableText(node, "[aria-hidden='true'], [hidden], [aria-live='off']"))
        .join("");
    let before = read();
    return announceChanges(
      region,
      () => ({ level: politeness === "assertive" ? "quiet" : "brief", lasting: true }),
      () => {
        const text = read();
        if (text === before) return;
        before = text;
        return text;
      },
    );
  });
  const wraps = () =>
    Object.hasOwn(item.node.props, "weight") ||
    live() !== undefined ||
    item.node.accessibility.hidden !== undefined;
  return (
    <Show when={wraps()} fallback={<View node={item.node} host={item.host} />}>
      <div
        ref={region}
        class="culmen-a2ui-surface__item"
        style={weight() > 0 ? { flex: `${weight()} 1 0` } : undefined}
        aria-live={live()}
        aria-hidden={item.node.accessibility.hidden ? "true" : undefined}
      >
        <View node={item.node} host={item.host} />
      </div>
    </Show>
  );
}

function View(view: { node: A2uiNode; host: Host }) {
  const [touched, setTouched] = createSignal(false);
  const Renderer = dynamic(() => {
    if (view.node.pending) return Pending;
    const components = view.host.catalogs()[view.node.catalogId ?? ""]?.components ?? {};
    return Object.hasOwn(components, view.node.component)
      ? components[view.node.component]
      : undefined;
  });
  return (
    <Renderer
      node={view.node}
      child={<Nodes each={view.node.child ? [view.node.child] : []} host={view.host} />}
      children={<Nodes each={view.node.children} host={view.host} />}
      slot={(name: string) => <Nodes each={view.node.slots[name] ?? []} host={view.host} />}
      errors={touched() ? view.node.errors : []}
      setValue={(prop: string, value: A2uiValue, details: ChangeDetails) => {
        const path = view.node.bindings[prop];
        if (path !== undefined) view.host.props.onDataChange?.(path, value, details);
        if (!details.canceled) setTouched(true);
      }}
      media={(url: unknown, kind: A2uiMediaKind) => a2uiMediaUrl(url, kind, view.host.props.media)}
      dispatch={(event?: Event) => {
        const details = changeFrom("press", event);
        const message = runA2uiAction(view.host.props.surface, view.node, {
          logics: view.host.catalogs(),
          byPerson: changedBy(details) === "person",
        });
        if (message instanceof Promise)
          void message.then((late) => late && view.host.send(late, details));
        else if (message) view.host.send(message, details);
      }}
    />
  );
}

export function Surface(props: SurfaceProps) {
  const rest = omit(
    props,
    "surface",
    "catalogs",
    "onDataChange",
    "onMessage",
    "agentFunctions",
    "media",
    "streaming",
    "class",
  );
  const catalogs = createMemo(() => props.catalogs);
  const send: Host["send"] = (message, details) => props.onMessage?.(message, details);
  const host: Host = { props, catalogs, send };
  const view = createMemo(() =>
    resolveA2uiSurface(props.surface, catalogs(), props.streaming === true),
  );
  const root = () => view().root;
  const requests = createMemo(() =>
    props.agentFunctions
      ? [
          ...view().calls,
          ...view().errors.map((error): A2uiRendererMessage => ({ version: "1.0", error })),
        ]
      : [],
  );
  let sent = new Set<string>();
  createEffect(requests, (messages) => {
    const before = sent;
    sent = new Set(messages.map((message) => JSON.stringify(message)));
    for (const message of messages)
      if (!before.has(JSON.stringify(message))) send(message, createChange("evaluate"));
  });
  return (
    <div
      {...rest}
      class={["culmen-a2ui-surface", props.class]}
      data-surface-id={props.surface.id}
      data-streaming={props.streaming ? "" : undefined}
      aria-busy={props.streaming ? "true" : undefined}
    >
      <Nodes each={root() ? [root()!] : []} host={host} />
    </div>
  );
}
