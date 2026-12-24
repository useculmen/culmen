"use client";

import { flowCanvasMessages } from "@culmen/core";
import {
  hasPortRows,
  portKeyOf,
  sameValue,
  type FlowNode,
  type FlowPort,
  type indexFlow,
  type PortSide,
} from "@culmen/core/engines/canvas";
import type { canvasPrimitive } from "@culmen/core/engines/canvas-primitive";
import { moreHorizontalIcon } from "@culmen/icons";
import type { PrimitiveHandle } from "@ui-sdk/react/primitive";
import { memo, useId, type MouseEvent, type ReactNode } from "react";
import { IconButton } from "../icon-button/icon-button.tsx";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Part } from "../part.tsx";
import type { FlowCanvasKind } from "./types.ts";

export type CanvasHandle = PrimitiveHandle<typeof canvasPrimitive>;

export type FlowIndex<T extends FlowNode> = ReturnType<typeof indexFlow<T, FlowCanvasKind>>;

export interface NodeActions {
  preload: () => void;
  openNode: (id: string, event: MouseEvent<HTMLElement>) => void;
}

interface SharedProps<T extends FlowNode> {
  canvas: CanvasHandle;
  hintId: string;
  actions: NodeActions;
  readOnly: boolean;
  content: ((node: T) => ReactNode) | undefined;
}

interface NodeProps<T extends FlowNode> extends SharedProps<T> {
  node: T;
  kind: FlowCanvasKind | undefined;
  hint: string;
  isMenuOpen: boolean;
}

function ContentParts<T extends FlowNode>({
  node,
  content,
}: {
  node: T;
  content: (node: T) => ReactNode;
}) {
  return <div className="culmen-flow-canvas__content">{content(node)}</div>;
}

const Content = memo(ContentParts, sameValue) as typeof ContentParts;

function Ports({
  canvas,
  node,
  side,
  ports = [],
  isLabelled,
}: {
  canvas: CanvasHandle;
  node: string;
  side: PortSide;
  ports: readonly FlowPort[] | undefined;
  isLabelled: boolean;
}) {
  return (
    <>
      {ports.map(({ id, label }) => {
        const key = portKeyOf(node, side, id);
        return (
          <span key={id} className="culmen-flow-canvas__port" data-side={side}>
            <Part
              of={canvas}
              slot="port"
              keyed={{ value: key }}
              as="span"
              className="culmen-flow-canvas__dot"
              data-port={key}
            />
            {isLabelled && label}
          </span>
        );
      })}
    </>
  );
}

function NodeParts<T extends FlowNode>({
  canvas,
  hintId,
  actions,
  readOnly,
  content,
  node,
  kind,
  hint,
  isMenuOpen,
}: NodeProps<T>) {
  const { t } = useMessages(flowCanvasMessages);
  const nameId = useId();
  const { id, label } = node;
  const part = { value: id };
  const isInRows = kind !== undefined && hasPortRows(kind);
  return (
    <Part
      of={canvas}
      slot="node"
      keyed={part}
      as="li"
      className="culmen-flow-canvas__node"
      data-node={id}
    >
      <div className="culmen-flow-canvas__title">
        {kind?.icon && (
          <Icon icon={kind.icon} size="sm" className="culmen-flow-canvas__icon" decorative />
        )}
        <Part
          of={canvas}
          slot="handle"
          keyed={part}
          as="button"
          type="button"
          className="culmen-flow-canvas__handle"
          aria-describedby={`${nameId} ${hintId}`}
        >
          {label}
        </Part>
        {!readOnly && (
          <Part
            of={canvas}
            slot="menu"
            keyed={part}
            as="button"
            render={
              <IconButton
                className="culmen-flow-canvas__menu"
                icon={moreHorizontalIcon}
                size="sm"
                tooltip={false}
                aria-label={t("flowCanvas.actions", { node: label })}
                aria-haspopup="menu"
                aria-expanded={isMenuOpen}
                onPointerEnter={actions.preload}
                onClick={(event) => actions.openNode(id, event)}
              />
            }
          />
        )}
      </div>
      <span className="culmen-flow-canvas__hint" id={nameId}>
        {hint}
      </span>
      <div
        className="culmen-flow-canvas__ports"
        aria-hidden="true"
        data-rows={isInRows ? "" : undefined}
      >
        <Ports canvas={canvas} node={id} side="input" ports={kind?.inputs} isLabelled={isInRows} />
        <Ports
          canvas={canvas}
          node={id}
          side="output"
          ports={kind?.outputs}
          isLabelled={isInRows}
        />
      </div>
      {content && <Content node={node} content={content} />}
    </Part>
  );
}

const Node = memo(NodeParts, sameValue) as typeof NodeParts;

export interface FlowNodesProps<T extends FlowNode> extends SharedProps<T> {
  nodes: readonly T[];
  index: FlowIndex<T>;
  menuNode: string | undefined;
}

function NodeList<T extends FlowNode>({ nodes, index, menuNode, ...shared }: FlowNodesProps<T>) {
  const { t, locale } = useMessages(flowCanvasMessages);
  const describe = index.describe(t, locale);
  return (
    <ul className="culmen-flow-canvas__nodes" role="list">
      {nodes.map((node) => (
        <Node
          key={node.id}
          {...shared}
          node={node}
          kind={index.kindOf(node.id)}
          hint={describe(node.id)}
          isMenuOpen={menuNode === node.id}
        />
      ))}
    </ul>
  );
}

const Kept = memo(NodeList) as typeof NodeList;

export function FlowNodes<T extends FlowNode>(props: FlowNodesProps<T>) {
  return <Kept {...props} />;
}
