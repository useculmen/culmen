"use client";

import { flowCanvasMessages } from "@culmen/core";
import { flowMoves, type AddTarget, type FlowMenuPlace } from "@culmen/core/engines/canvas";
import { useMessages } from "../locale/locale.tsx";
import { AnchoredMenu, type AnchoredMenuProps } from "../menu/anchored-menu.tsx";
import { Group, GroupLabel, Item, Separator, Sub, SubContent, SubTrigger } from "../menu/menu.tsx";
import type { FlowCanvasKind } from "./types.ts";

export interface FlowCanvasMenuProps extends Required<
  Pick<AnchoredMenuProps, "focus" | "onClose" | "finalFocus">
> {
  place: FlowMenuPlace;
  kindsFor: (target: AddTarget) => readonly FlowCanvasKind[];
  onAdd: (kind: string, target: AddTarget, event: Event) => void;
  onConnect: (node: string, output: string) => void;
  onDisconnect: (link: string, event: Event) => void;
  onMove: (node: string, x: number, y: number, event: Event) => void;
  onRemove: (node: string, event: Event) => void;
}

type Actions = Omit<FlowCanvasMenuProps, "place" | "focus" | "onClose" | "finalFocus">;

function Kinds({
  target,
  kindsFor,
  onAdd,
}: Pick<Actions, "kindsFor" | "onAdd"> & { target: AddTarget }) {
  const { t } = useMessages(flowCanvasMessages);
  const kinds = kindsFor(target);
  if (kinds.length === 0) return <Item disabled>{t("flowCanvas.nothingToAdd")}</Item>;
  return (
    <>
      {kinds.map(({ id, label, icon }) => (
        <Item key={id} {...(icon && { icon })} onSelect={(event) => onAdd(id, target, event)}>
          {label}
        </Item>
      ))}
    </>
  );
}

function LinkItems({
  place: { link, target },
  onDisconnect,
  ...adding
}: Actions & { place: Extract<FlowMenuPlace, { type: "link" }> }) {
  const { t } = useMessages(flowCanvasMessages);
  return (
    <>
      <Sub>
        <SubTrigger>{t("flowCanvas.addHere")}</SubTrigger>
        <SubContent>
          <Kinds {...adding} target={target} />
        </SubContent>
      </Sub>
      <Item destructive onSelect={(event) => onDisconnect(link, event)}>
        {t("flowCanvas.removeLink")}
      </Item>
    </>
  );
}

function NodeItems({
  place: { node, outputs, links },
  onConnect,
  onDisconnect,
  onMove,
  onRemove,
  ...adding
}: Actions & { place: Extract<FlowMenuPlace, { type: "node" }> }) {
  const { t } = useMessages(flowCanvasMessages);
  const isOne = outputs.length === 1;
  return (
    <>
      {outputs.map(({ id, label, target }) => (
        <Sub key={`add ${id}`}>
          <SubTrigger>
            {isOne ? t("flowCanvas.addAfter") : t("flowCanvas.addAfterPort", { port: label })}
          </SubTrigger>
          <SubContent>
            <Kinds {...adding} target={target} />
          </SubContent>
        </Sub>
      ))}
      {outputs.map(({ id, label, connects }) => (
        <Item key={`connect ${id}`} disabled={!connects} onSelect={() => onConnect(node, id)}>
          {isOne ? t("flowCanvas.connect") : t("flowCanvas.connectPort", { port: label })}
        </Item>
      ))}
      {links.length > 0 && (
        <Sub>
          <SubTrigger>{t("flowCanvas.disconnect")}</SubTrigger>
          <SubContent>
            {links.map(({ id, node: other, way }) => (
              <Item key={id} onSelect={(event) => onDisconnect(id, event)}>
                {t(way === "from" ? "flowCanvas.fromNode" : "flowCanvas.toNode", { node: other })}
              </Item>
            ))}
          </SubContent>
        </Sub>
      )}
      <Sub>
        <SubTrigger>{t("flowCanvas.move")}</SubTrigger>
        <SubContent>
          {flowMoves.map(([label, x, y]) => (
            <Item key={label} closeOnSelect={false} onSelect={(event) => onMove(node, x, y, event)}>
              {t(label)}
            </Item>
          ))}
        </SubContent>
      </Sub>
      <Separator />
      <Item destructive onSelect={(event) => onRemove(node, event)}>
        {t("flowCanvas.remove")}
      </Item>
    </>
  );
}

export function FlowCanvasMenu({
  place,
  focus,
  onClose,
  finalFocus,
  ...actions
}: FlowCanvasMenuProps) {
  return (
    <AnchoredMenu anchor={place.anchor} focus={focus} onClose={onClose} finalFocus={finalFocus}>
      {place.type === "add" && (
        <Group>
          <GroupLabel>{place.title}</GroupLabel>
          <Kinds kindsFor={actions.kindsFor} onAdd={actions.onAdd} target={place.target} />
        </Group>
      )}
      {place.type === "link" && <LinkItems {...actions} place={place} />}
      {place.type === "node" && <NodeItems {...actions} place={place} />}
    </AnchoredMenu>
  );
}
