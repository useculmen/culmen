"use client";

import { attributeChange, flowCanvasMessages } from "@culmen/core";
import {
  indexFlow,
  looseEndTarget,
  type Flow,
  type FlowChangeDetails,
  type FlowMenuPlace,
  type FlowNode,
} from "@culmen/core/engines/canvas";
import { canvasPrimitive } from "@culmen/core/engines/canvas-primitive";
import { usePrimitive } from "@ui-sdk/react/primitive";
import { useId, useMemo, useRef, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { classes } from "../classes.ts";
import type { MenuFocus } from "../lazy-menu.ts";
import { useMessages } from "../locale/locale.tsx";
import { Part } from "../part.tsx";
import { mergeRefs } from "../refs.ts";
import { useStableActions } from "../stable-actions.ts";
import { useStableHandle } from "../stable-handle.ts";
import { Choosing, FirstNode, FlowControls } from "./flow-controls.tsx";
import { FlowLinks } from "./flow-link.tsx";
import { FlowNodes } from "./flow-node.tsx";
import type { FlowCanvasProps } from "./types.ts";

const loadMenu = () => import("./flow-canvas-menu.tsx");

type LoadedMenu = Awaited<ReturnType<typeof loadMenu>>;

const focusFor = ({ detail }: MouseEvent): MenuFocus => (detail === 0 ? "first" : "popup");

export function FlowCanvas<T extends FlowNode>({
  kinds,
  loops = false,
  readOnly = false,
  flow: given,
  defaultFlow,
  onFlowChange,
  selection,
  defaultSelection,
  onSelectionChange,
  view,
  defaultView,
  onViewChange,
  createNode,
  children,
  className,
  ref,
  ...rest
}: FlowCanvasProps<T>) {
  const { t } = useMessages(flowCanvasMessages);
  const hintId = useId();
  const [own, setOwn] = useState<Flow<T>>(() => defaultFlow ?? { nodes: [], links: [] });
  const flow = given ?? own;
  const index = useMemo(() => indexFlow(flow, kinds), [flow, kinds]);

  const [Menu, setMenu] = useState<LoadedMenu>();
  const [place, setPlace] = useState<FlowMenuPlace | null>(null);
  const [menuFocus, setMenuFocus] = useState<MenuFocus | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const returnTo = useRef<HTMLElement>(null);

  const load = () =>
    void loadMenu().then(setMenu, () => {
      setMenuFocus(null);
    });
  const openMenu = (next: FlowMenuPlace, focus: MenuFocus, back: HTMLElement | null) => {
    returnTo.current = back;
    setPlace(next);
    setMenuFocus(focus);
    load();
  };
  const handleOf = (node: string) =>
    root.current?.querySelector<HTMLElement>(
      `[data-node="${CSS.escape(node)}"] .culmen-flow-canvas__handle`,
    ) ?? null;

  const handle = usePrimitive(canvasPrimitive, {
    flow: flow as Flow<never>,
    rules: { kinds, loops },
    readOnly,
    onFlowChange: (next, details) => {
      const attributed = attributeChange(details) as unknown as FlowChangeDetails<T>;
      onFlowChange?.(next as Flow<T>, attributed);
      if (!details.canceled) setOwn(next as Flow<T>);
    },
    selection,
    defaultSelection,
    onSelectionChange: (next, details) => onSelectionChange?.(next, attributeChange(details)),
    view,
    defaultView,
    onViewChange: (next, details) => onViewChange?.(next, attributeChange(details)),
    createNode,
    onLooseEnd: ({ event, ...end }) =>
      openMenu(
        {
          type: "add",
          title: t("flowCanvas.add"),
          anchor: { x: event.clientX, y: event.clientY },
          target: looseEndTarget(end),
        },
        "popup",
        handleOf(end.node),
      ),
    message: ({ type, ...values }) =>
      t(
        `flowCanvas.${type}`,
        ("zoom" in values ? { zoom: Math.round(values.zoom * 100) } : values) as never,
      ),
  });
  const canvas = useStableHandle(handle);

  const actions = useStableActions({
    preload: load,
    openAdd: (event: MouseEvent<HTMLElement>) => {
      const anchor = event.currentTarget;
      openMenu(
        { type: "add", anchor, target: {}, title: t("flowCanvas.add") },
        focusFor(event),
        anchor,
      );
    },
    openNode: (node: string, event: MouseEvent<HTMLElement>) => {
      const anchor = event.currentTarget;
      const connects = (output: string) => canvas.api.targetsFrom(node, output).length > 0;
      openMenu({ ...index.menuOf(node, connects), anchor }, focusFor(event), anchor);
    },
    openLink: (link: string, { clientX: x, clientY: y }: MouseEvent) => {
      if (readOnly || canvas.api.connecting.active()) return;
      openMenu(
        { type: "link", link, anchor: { x, y }, target: { on: link } },
        "popup",
        handleOf(index.links.get(link)?.from ?? ""),
      );
    },
  });
  const isEmpty = flow.nodes.length === 0;

  return (
    <Part
      role="group"
      {...rest}
      of={handle}
      slot="root"
      keyed={{}}
      as="div"
      ref={attach}
      className={classes("culmen-flow-canvas", className)}
      data-read-only={readOnly ? "" : undefined}
    >
      <span className="culmen-flow-canvas__hint" id={hintId}>
        {t(readOnly ? "flowCanvas.readOnlyHint" : "flowCanvas.hint")}
      </span>
      <Part of={handle} slot="surface" keyed={{}} as="div" className="culmen-flow-canvas__surface">
        <Part of={handle} slot="pane" keyed={{}} as="div" className="culmen-flow-canvas__pane">
          <Part of={handle} slot="world" keyed={{}} as="div" className="culmen-flow-canvas__world">
            <FlowLinks canvas={canvas} actions={actions} links={flow.links} />
            <FlowNodes
              canvas={canvas}
              hintId={hintId}
              actions={actions}
              readOnly={readOnly}
              content={children}
              nodes={flow.nodes}
              index={index}
              menuNode={menuFocus && place?.type === "node" ? place.node : undefined}
            />
            <svg className="culmen-flow-canvas__links" aria-hidden="true">
              <Part
                of={handle}
                slot="loose"
                keyed={{}}
                as="path"
                className="culmen-flow-canvas__loose"
              />
            </svg>
          </Part>
        </Part>
        <Part of={handle} slot="lasso" keyed={{}} as="div" className="culmen-flow-canvas__lasso" />
      </Part>
      {isEmpty && <FirstNode canvas={canvas} readOnly={readOnly} onAdd={actions.openAdd} />}
      <Choosing canvas={canvas} />
      <FlowControls canvas={canvas} readOnly={readOnly} isEmpty={isEmpty} onAdd={actions.openAdd} />
      {Menu && place && (
        <Menu.FlowCanvasMenu
          place={place}
          focus={menuFocus}
          kindsFor={(target) =>
            canvas.api.kindsFor(target).map(({ id: kind }) => index.kinds.get(kind)!)
          }
          onAdd={(kind, target, event) => {
            returnTo.current = null;
            flushSync(() => void canvas.api.add({ ...target, kind }, event));
          }}
          onConnect={(node, output) => {
            returnTo.current = handleOf(node);
            canvas.api.startFrom(node, output);
          }}
          onDisconnect={(link, event) => canvas.api.disconnect({ link }, event)}
          onMove={(node, x, y, event) => canvas.api.moveBy(node, x, y, event)}
          onRemove={(node, event) => {
            returnTo.current = null;
            flushSync(() => void canvas.api.remove({ node }, event));
          }}
          onClose={() => setMenuFocus(null)}
          finalFocus={() => returnTo.current ?? canvas.api.focusAfterMenu()}
        />
      )}
    </Part>
  );
}
