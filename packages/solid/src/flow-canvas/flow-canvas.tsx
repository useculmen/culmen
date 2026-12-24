import {
  createMemo,
  createSignal,
  createUniqueId,
  deep,
  For,
  merge,
  omit,
  onCleanup,
  Show,
  untrack,
} from "solid-js";
import type { Component } from "solid-js";
import { Dynamic, type JSX } from "@solidjs/web";
import { attributeChange, flowCanvasMessages, type SpecProps } from "@culmen/core";
import {
  flowStep,
  hasPortRows,
  portKeyOf,
  sameValue,
  type Flow,
  type FlowChangeDetails,
  type FlowKind,
  type FlowLink,
  type FlowNode,
  type FlowPort,
  type PortSide,
} from "@culmen/core/engines/canvas";
import {
  canvasPrimitive,
  type FlowPrimitiveOptions,
  type FlowView,
} from "@culmen/core/engines/canvas-primitive";
import type { ChangeDetails } from "@culmen/core";
import type spec from "@culmen/core/specs/flow-canvas";
import {
  addIcon,
  maximizeIcon,
  moreHorizontalIcon,
  redoIcon,
  undoIcon,
  zoomInIcon,
  zoomOutIcon,
  type IconSource,
} from "@culmen/icons";
import { usePrimitive } from "@ui-sdk/solid/primitive";
import { Button } from "../button/button.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { AddTarget, FlowCanvasMenuProps, FlowMenuPlace } from "./flow-canvas-menu.tsx";

export type { Flow, FlowChangeDetails, FlowLink, FlowNode, FlowPort, FlowView };

type FlowCanvasSpecProps = SpecProps<typeof spec>;

export interface FlowCanvasKind extends FlowKind {
  icon?: IconSource;
}

export interface FlowCanvasProps<T extends FlowNode>
  extends
    FlowCanvasSpecProps,
    Omit<
      JSX.HTMLAttributes<HTMLDivElement>,
      "children" | "onSelectionChange" | keyof FlowCanvasSpecProps
    > {
  kinds: readonly FlowCanvasKind[];
  flow?: Flow<T>;
  defaultFlow?: Flow<T>;
  onFlowChange?: (flow: Flow<T>, details: FlowChangeDetails<T>) => void;
  selection?: readonly string[];
  defaultSelection?: readonly string[];
  onSelectionChange?: (selection: string[], details: ChangeDetails) => void;
  view?: FlowView;
  defaultView?: FlowView;
  onViewChange?: (view: FlowView, details: ChangeDetails) => void;
  createNode?: (node: FlowNode) => T;
  children?: (node: T) => JSX.Element;
}

const itself = { equals: sameValue };

export function FlowCanvas<T extends FlowNode>(props: FlowCanvasProps<T>) {
  const { t, locale } = useMessages(flowCanvasMessages);
  const merged = merge({ readOnly: false, loops: false } as const, props);
  const rest = omit(
    merged,
    "kinds",
    "loops",
    "readOnly",
    "flow",
    "defaultFlow",
    "onFlowChange",
    "selection",
    "defaultSelection",
    "onSelectionChange",
    "view",
    "defaultView",
    "onViewChange",
    "createNode",
    "children",
    "class",
  );
  const id = createUniqueId();
  const [own, setOwn] = createSignal<Flow<T>>(
    untrack(() => props.defaultFlow ?? { nodes: [], links: [] }),
  );
  const flow = createMemo(() => deep(props.flow ?? own()));
  const nodes = createMemo(() => new Map(flow().nodes.map((node) => [node.id, node])));
  const links = createMemo(() => new Map(flow().links.map((link) => [link.id, link])));
  const kinds = createMemo(() => new Map(merged.kinds.map((kind) => [kind.id, kind])));
  const incoming = createMemo(() => Map.groupBy(flow().links, (link) => link.to));
  const outgoing = createMemo(() => Map.groupBy(flow().links, (link) => link.from));
  const labelOf = (node: string) => nodes().get(node)?.label ?? node;

  const [menu, setMenu] = createSignal<FlowMenuPlace | null>(null);
  const [menuOpen, setMenuOpen] = createSignal(false);
  const [Loaded, setLoaded] = createSignal<Component<FlowCanvasMenuProps> | null>(null);
  let loading = false;
  const loadMenu = () => {
    if (loading) return;
    loading = true;
    void import("./flow-canvas-menu.tsx").then(
      ({ FlowCanvasMenu }) => setLoaded(() => FlowCanvasMenu),
      () => {
        loading = false;
        setMenuOpen(false);
      },
    );
  };
  const openMenu = (place: FlowMenuPlace) => {
    setMenu(place);
    setMenuOpen(true);
    loadMenu();
  };

  const canvas = usePrimitive(
    canvasPrimitive,
    () =>
      ({
        flow: flow() as Flow<never>,
        rules: { kinds: merged.kinds, loops: merged.loops },
        readOnly: merged.readOnly,
        onFlowChange: (next, details) => {
          const attributed = attributeChange(details) as unknown as FlowChangeDetails<T>;
          props.onFlowChange?.(next as Flow<T>, attributed);
          if (!details.canceled) setOwn(() => next as Flow<T>);
        },
        selection: props.selection,
        defaultSelection: untrack(() => props.defaultSelection),
        onSelectionChange: (selection, details) =>
          props.onSelectionChange?.(selection, attributeChange(details)),
        view: props.view,
        defaultView: untrack(() => props.defaultView),
        onViewChange: (view, details) => props.onViewChange?.(view, attributeChange(details)),
        createNode: props.createNode,
        onLooseEnd: ({ node, output, x, y, event }) =>
          openMenu({
            type: "add",
            title: t("flowCanvas.add"),
            anchor: { x: event.clientX, y: event.clientY },
            target: {
              after: node,
              output,
              x: Math.round(x / flowStep) * flowStep,
              y: Math.round(y / flowStep - 1.5) * flowStep,
            },
          }),
        message: ({ type, ...values }) =>
          t(
            `flowCanvas.${type}`,
            ("zoom" in values
              ? { zoom: Math.round((values.zoom as number) * 100) }
              : values) as never,
          ),
      }) satisfies FlowPrimitiveOptions,
  );
  const { api, slot: useSlot } = canvas;
  const [isChoosing, setChoosing] = createSignal(false, { ownedWrite: true });
  onCleanup(
    canvas.instance.subscribe(() =>
      setChoosing(canvas.instance.get().connecting?.keyboard === true),
    ),
  );

  let root: HTMLDivElement | undefined;
  let returnTo: HTMLElement | null = null;
  const handleOf = (node: string) =>
    root?.querySelector<HTMLElement>(
      `[data-node="${CSS.escape(node)}"] .culmen-flow-canvas__handle`,
    ) ?? null;
  const openAdd = (anchor: HTMLElement) => {
    returnTo = anchor;
    openMenu({ type: "add", anchor, target: {}, title: t("flowCanvas.add") });
  };
  const openNode = (node: FlowNode, anchor: HTMLElement) => {
    returnTo = anchor;
    openMenu({
      type: "node",
      node: node.id,
      anchor,
      outputs: (kinds().get(node.kind)?.outputs ?? []).map((port) => ({
        id: port.id,
        label: port.label,
        target: { after: node.id, output: port.id },
        connects: api.targetsFrom(node.id, port.id).length > 0,
      })),
      links: [
        ...(incoming().get(node.id) ?? []).map((link) => ({
          id: link.id,
          node: labelOf(link.from),
          way: "from" as const,
        })),
        ...(outgoing().get(node.id) ?? []).map((link) => ({
          id: link.id,
          node: labelOf(link.to),
          way: "to" as const,
        })),
      ],
    });
  };
  const openLink = (link: string, event: MouseEvent) => {
    if (merged.readOnly || api.connecting.active()) return;
    returnTo = handleOf(links().get(link)?.from ?? "");
    openMenu({
      type: "link",
      link,
      anchor: { x: event.clientX, y: event.clientY },
      target: { on: link },
    });
  };
  const list = (names: string[]) =>
    new Intl.ListFormat(locale() ?? "en", { type: "conjunction" }).format(names);
  const linksOf = (node: string) => {
    const from = (incoming().get(node) ?? []).map((link) => labelOf(link.from));
    const outputs = kinds().get(nodes().get(node)?.kind ?? "")?.outputs ?? [];
    const to = (outgoing().get(node) ?? []).map((link) => {
      const port = outputs.find((output) => output.id === (link.output ?? outputs[0]?.id));
      return outputs.length > 1 && port
        ? t("flowCanvas.portTo", { node: labelOf(link.to), port: port.label })
        : labelOf(link.to);
    });
    return [
      from.length > 0 && t("flowCanvas.linkedFrom", { nodes: list(from) }),
      to.length > 0 && t("flowCanvas.linkedTo", { nodes: list(to) }),
    ];
  };

  const Port = (portProps: { node: string; side: PortSide; port: FlowPort; labelled: boolean }) => {
    const key = createMemo(() => portKeyOf(portProps.node, portProps.side, portProps.port.id));
    const port = useSlot("port", () => ({ value: key() }));
    return (
      <span class="culmen-flow-canvas__port" data-side={portProps.side}>
        <span {...port} class="culmen-flow-canvas__dot" data-port={key()} />
        <Show when={portProps.labelled}>{portProps.port.label}</Show>
      </span>
    );
  };

  const Node = (nodeProps: { id: string }) => {
    const node = createMemo(() => nodes().get(nodeProps.id), itself);
    const kind = createMemo(() => kinds().get(node()?.kind ?? ""));
    const inRows = () => {
      const now = kind();
      return now !== undefined && hasPortRows(now);
    };
    const part = () => ({ value: nodeProps.id });
    const view = merge(() => node() ?? {});
    const name = createUniqueId();
    const item = useSlot("node", part, { class: "culmen-flow-canvas__node" });
    const handle = useSlot("handle", part, {
      class: "culmen-flow-canvas__handle",
      get "aria-describedby"() {
        return `${name} ${id}-hint`;
      },
    });
    const menuButton = useSlot("menu", part);
    const kindLabel = () => {
      const label = kind()?.label;
      return label === node()?.label ? undefined : label;
    };
    return (
      <Show when={node()}>
        {(shown) => (
          <li {...item} data-node={nodeProps.id}>
            <div class="culmen-flow-canvas__title">
              <Show when={kind()?.icon}>
                {(icon) => (
                  <Icon icon={icon()} size="sm" class="culmen-flow-canvas__icon" decorative />
                )}
              </Show>
              <button type="button" {...handle}>
                {shown().label}
              </button>
              <Show when={!merged.readOnly}>
                <IconButton
                  {...menuButton}
                  class="culmen-flow-canvas__menu"
                  icon={moreHorizontalIcon}
                  size="sm"
                  tooltip={false}
                  aria-label={t("flowCanvas.actions", { node: shown().label })}
                  aria-haspopup="menu"
                  aria-expanded={
                    menuOpen() && (menu() as { node?: string }).node === nodeProps.id
                      ? "true"
                      : "false"
                  }
                  onPointerEnter={loadMenu}
                  onClick={(event) => openNode(shown(), event.currentTarget)}
                />
              </Show>
            </div>
            <span class="culmen-flow-canvas__hint" id={name}>
              {[kindLabel(), ...linksOf(nodeProps.id)].filter(Boolean).join("; ")}
            </span>
            <div
              class="culmen-flow-canvas__ports"
              aria-hidden="true"
              data-rows={inRows() ? "" : undefined}
            >
              <For each={kind()?.inputs ?? []} keyed={(port) => port.id}>
                {(port) => (
                  <Port node={nodeProps.id} side="input" port={port()} labelled={inRows()} />
                )}
              </For>
              <For each={kind()?.outputs ?? []} keyed={(port) => port.id}>
                {(port) => (
                  <Port node={nodeProps.id} side="output" port={port()} labelled={inRows()} />
                )}
              </For>
            </div>
            <Show when={props.children}>
              {(content) => <div class="culmen-flow-canvas__content">{content()(view as T)}</div>}
            </Show>
          </li>
        )}
      </Show>
    );
  };

  const Link = (linkProps: { id: string }) => {
    const link = createMemo<FlowLink>(
      (previous) => links().get(linkProps.id) ?? previous!,
      itself as never,
    );
    const part = () => ({ value: linkProps.id, link: link() });
    const line = useSlot("link", part, { class: "culmen-flow-canvas__line" });
    const reach = useSlot("link", () => ({ ...part(), id: `${linkProps.id}-reach` }), {
      class: "culmen-flow-canvas__reach",
    });
    const label = useSlot("link-label", part, { class: "culmen-flow-canvas__link-label" });
    return (
      <g
        class="culmen-flow-canvas__link"
        data-link={linkProps.id}
        onClick={(event) => openLink(linkProps.id, event)}
      >
        <path {...reach} />
        <path {...line} />
        <Show when={link().label}>{(text) => <text {...label}>{text()}</text>}</Show>
      </g>
    );
  };

  const group = useSlot("root", () => ({}), rest);
  const surface = useSlot("surface", () => ({}), { class: "culmen-flow-canvas__surface" });
  const pane = useSlot("pane", () => ({}), { class: "culmen-flow-canvas__pane" });
  const world = useSlot("world", () => ({}), { class: "culmen-flow-canvas__world" });
  const loose = useSlot("loose", () => ({}), { class: "culmen-flow-canvas__loose" });
  const lasso = useSlot("lasso", () => ({}), { class: "culmen-flow-canvas__lasso" });
  const first = useSlot("first");
  const undo = useSlot("undo");
  const redo = useSlot("redo");
  const isEmpty = () => flow().nodes.length === 0;

  return (
    <div
      role="group"
      {...group}
      ref={(element: HTMLDivElement) => {
        root = element;
      }}
      class={["culmen-flow-canvas", merged.class]}
      data-read-only={merged.readOnly ? "" : undefined}
    >
      <span class="culmen-flow-canvas__hint" id={`${id}-hint`}>
        {t(merged.readOnly ? "flowCanvas.readOnlyHint" : "flowCanvas.hint")}
      </span>
      <div {...surface}>
        <div {...pane}>
          <div {...world}>
            <svg class="culmen-flow-canvas__links" aria-hidden="true">
              <For each={flow().links.map((link) => link.id)}>{(link) => <Link id={link} />}</For>
            </svg>
            <ul class="culmen-flow-canvas__nodes" role="list">
              <For each={flow().nodes.map((node) => node.id)}>{(node) => <Node id={node} />}</For>
            </ul>
            <svg class="culmen-flow-canvas__links" aria-hidden="true">
              <path {...loose} />
            </svg>
          </div>
        </div>
        <div {...lasso} />
      </div>
      <Show when={isEmpty()}>
        <div class="culmen-flow-canvas__empty">
          <p class="culmen-flow-canvas__empty-text">{t("flowCanvas.empty")}</p>
          <Show when={!merged.readOnly}>
            <Button
              {...first}
              startIcon={addIcon}
              aria-haspopup="menu"
              onClick={(event) => openAdd(event.currentTarget)}
            >
              {t("flowCanvas.addFirst")}
            </Button>
          </Show>
        </div>
      </Show>
      <Show when={isChoosing()}>
        <div class="culmen-flow-canvas__choosing">
          {t("flowCanvas.choose")}
          <Button size="sm" variant="ghost" onClick={() => api.stopConnecting()}>
            {t("flowCanvas.stop")}
          </Button>
        </div>
      </Show>
      <div class="culmen-flow-canvas__controls" role="group" aria-label={t("flowCanvas.controls")}>
        <Show when={!merged.readOnly && !isEmpty()}>
          <Button
            size="sm"
            variant="outline"
            startIcon={addIcon}
            class="culmen-flow-canvas__add"
            aria-haspopup="menu"
            onClick={(event) => openAdd(event.currentTarget)}
          >
            {t("flowCanvas.add")}
          </Button>
        </Show>
        <div class="culmen-flow-canvas__quiet">
          <Show when={!merged.readOnly}>
            <IconButton {...undo} size="sm" icon={undoIcon} aria-label={t("flowCanvas.undo")} />
            <IconButton {...redo} size="sm" icon={redoIcon} aria-label={t("flowCanvas.redo")} />
          </Show>
          <IconButton
            size="sm"
            icon={zoomOutIcon}
            aria-label={t("flowCanvas.zoomOut")}
            onClick={() => api.viewport.zoomBy(0.8)}
          />
          <IconButton
            size="sm"
            icon={zoomInIcon}
            aria-label={t("flowCanvas.zoomIn")}
            onClick={() => api.viewport.zoomBy(1.25)}
          />
          <IconButton
            size="sm"
            icon={maximizeIcon}
            aria-label={t("flowCanvas.fit")}
            onClick={(event) => api.fit(event)}
          />
        </div>
      </div>
      <Show when={Loaded()}>
        {(Ready) => (
          <Show when={menu()}>
            {(place) => (
              <Dynamic
                component={Ready()}
                place={place()}
                kindsFor={(target: AddTarget) =>
                  api.kindsFor(target).map(({ id: kind }) => kinds().get(kind)!)
                }
                onAdd={(kind: string, target: AddTarget, event: Event) => {
                  returnTo = null;
                  api.add({ ...target, kind }, event);
                }}
                onConnect={(node: string, output: string) => {
                  returnTo = handleOf(node);
                  api.startFrom(node, output);
                }}
                onDisconnect={(link: string, event: Event) => api.disconnect({ link }, event)}
                onMove={(node: string, x: number, y: number, event: Event) =>
                  api.moveBy(node, 2 * x * flowStep, 2 * y * flowStep, event)
                }
                onRemove={(node: string, event: Event) => {
                  returnTo = null;
                  api.remove({ node }, event);
                }}
                onClose={() => setMenuOpen(false)}
                finalFocus={() => returnTo ?? api.focusAfterMenu()}
              />
            )}
          </Show>
        )}
      </Show>
    </div>
  );
}
