import { flowCanvasMessages } from "@culmen/core";
import type { AddRequest } from "@culmen/core/engines/canvas";
import type { IconSource } from "@culmen/icons";
import { createMenuController } from "@ui-sdk/core/menu";
import { createEffect, For, Show } from "solid-js";
import { useMessages } from "../locale/locale.tsx";
import { Menu } from "../menu/menu.tsx";

export type AddTarget = Omit<AddRequest, "kind" | "label">;

export interface MenuKind {
  id: string;
  label: string;
  icon?: IconSource;
}

interface MenuLink {
  id: string;
  node: string;
  way: "from" | "to";
}

export type FlowMenuPlace = { anchor: HTMLElement | { x: number; y: number } } & (
  | { type: "add"; target: AddTarget; title: string }
  | { type: "link"; link: string; target: AddTarget }
  | {
      type: "node";
      node: string;
      outputs: readonly { id: string; label: string; target: AddTarget; connects: boolean }[];
      links: readonly MenuLink[];
    }
);

export interface FlowCanvasMenuProps {
  place: FlowMenuPlace;
  kindsFor: (target: AddTarget) => readonly MenuKind[];
  onAdd: (kind: string, target: AddTarget, event: Event) => void;
  onConnect: (node: string, output: string) => void;
  onDisconnect: (link: string, event: Event) => void;
  onMove: (node: string, x: -1 | 0 | 1, y: -1 | 0 | 1, event: Event) => void;
  onRemove: (node: string, event: Event) => void;
  onClose: () => void;
  finalFocus: () => HTMLElement | null;
}

const directions = [
  ["flowCanvas.moveLeft", -1, 0],
  ["flowCanvas.moveRight", 1, 0],
  ["flowCanvas.moveUp", 0, -1],
  ["flowCanvas.moveDown", 0, 1],
] as const;

export function FlowCanvasMenu(props: FlowCanvasMenuProps) {
  const { t } = useMessages(flowCanvasMessages);
  const controller = createMenuController();
  createEffect(
    () => props.place,
    () => {
      void controller.open();
    },
  );
  const placeAs = <T extends FlowMenuPlace["type"]>(type: T) =>
    props.place.type === type ? (props.place as Extract<FlowMenuPlace, { type: T }>) : undefined;

  const Kinds = (kinds: { target: AddTarget }) => (
    <For
      each={props.kindsFor(kinds.target)}
      keyed={(kind) => kind.id}
      fallback={<Menu.Item disabled>{t("flowCanvas.nothingToAdd")}</Menu.Item>}
    >
      {(kind) => (
        <Menu.Item
          {...(kind().icon && { icon: kind().icon! })}
          onSelect={(event) => props.onAdd(kind().id, kinds.target, event)}
        >
          {kind().label}
        </Menu.Item>
      )}
    </For>
  );

  return (
    <Menu.Root controller={controller} onOpenChange={(open) => !open && props.onClose()}>
      <Menu.Content anchor={props.place.anchor} align="start" finalFocus={() => props.finalFocus()}>
        <Show when={placeAs("add")}>
          {(place) => (
            <Menu.Group>
              <Menu.GroupLabel>{place().title}</Menu.GroupLabel>
              <Kinds target={place().target} />
            </Menu.Group>
          )}
        </Show>
        <Show when={placeAs("link")}>
          {(place) => (
            <>
              <Menu.Sub>
                <Menu.SubTrigger>{t("flowCanvas.addHere")}</Menu.SubTrigger>
                <Menu.SubContent>
                  <Kinds target={place().target} />
                </Menu.SubContent>
              </Menu.Sub>
              <Menu.Item destructive onSelect={(event) => props.onDisconnect(place().link, event)}>
                {t("flowCanvas.removeLink")}
              </Menu.Item>
            </>
          )}
        </Show>
        <Show when={placeAs("node")}>
          {(place) => {
            const isOne = () => place().outputs.length === 1;
            return (
              <>
                <For each={place().outputs} keyed={(output) => output.id}>
                  {(output) => (
                    <Menu.Sub>
                      <Menu.SubTrigger>
                        {isOne()
                          ? t("flowCanvas.addAfter")
                          : t("flowCanvas.addAfterPort", { port: output().label })}
                      </Menu.SubTrigger>
                      <Menu.SubContent>
                        <Kinds target={output().target} />
                      </Menu.SubContent>
                    </Menu.Sub>
                  )}
                </For>
                <For each={place().outputs} keyed={(output) => output.id}>
                  {(output) => (
                    <Menu.Item
                      disabled={!output().connects}
                      onSelect={() => props.onConnect(place().node, output().id)}
                    >
                      {isOne()
                        ? t("flowCanvas.connect")
                        : t("flowCanvas.connectPort", { port: output().label })}
                    </Menu.Item>
                  )}
                </For>
                <Show when={place().links.length > 0}>
                  <Menu.Sub>
                    <Menu.SubTrigger>{t("flowCanvas.disconnect")}</Menu.SubTrigger>
                    <Menu.SubContent>
                      <For each={place().links} keyed={(link) => link.id}>
                        {(link) => (
                          <Menu.Item onSelect={(event) => props.onDisconnect(link().id, event)}>
                            {t(
                              link().way === "from" ? "flowCanvas.fromNode" : "flowCanvas.toNode",
                              {
                                node: link().node,
                              },
                            )}
                          </Menu.Item>
                        )}
                      </For>
                    </Menu.SubContent>
                  </Menu.Sub>
                </Show>
                <Menu.Sub>
                  <Menu.SubTrigger>{t("flowCanvas.move")}</Menu.SubTrigger>
                  <Menu.SubContent>
                    <For each={directions}>
                      {([label, x, y]) => (
                        <Menu.Item
                          closeOnSelect={false}
                          onSelect={(event) => props.onMove(place().node, x, y, event)}
                        >
                          {t(label)}
                        </Menu.Item>
                      )}
                    </For>
                  </Menu.SubContent>
                </Menu.Sub>
                <Menu.Separator />
                <Menu.Item destructive onSelect={(event) => props.onRemove(place().node, event)}>
                  {t("flowCanvas.remove")}
                </Menu.Item>
              </>
            );
          }}
        </Show>
      </Menu.Content>
    </Menu.Root>
  );
}
