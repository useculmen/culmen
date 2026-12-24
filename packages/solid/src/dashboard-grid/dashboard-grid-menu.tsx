import { dashboardGridMessages } from "@culmen/core";
import { tileSteps, type TileStep } from "@culmen/core/engines/dashboard";
import { createMenuController } from "@ui-sdk/core/menu";
import { createEffect, For, untrack } from "solid-js";
import { useMessages } from "../locale/locale.tsx";
import { Menu } from "../menu/menu.tsx";

export interface DashboardMenuPlace {
  tile: string;
  anchor: HTMLElement;
  isStacked: boolean;
}

export interface DashboardGridMenuProps {
  place: DashboardMenuPlace;
  isGone: boolean;
  onMove: (x: TileStep, y: TileStep, event: Event) => void;
  onSize: (width: TileStep, height: TileStep, event: Event) => void;
  onRemove: (event: Event) => void;
  onClose: () => void;
  finalFocus: () => HTMLElement | null;
}

export function DashboardGridMenu(props: DashboardGridMenuProps) {
  const { t } = useMessages(dashboardGridMessages);
  const controller = createMenuController();
  createEffect(
    () => props.place,
    () => {
      if (untrack(() => props.isGone)) props.onClose();
      else void controller.open();
    },
  );
  createEffect(
    () => props.isGone,
    (isGone) => {
      if (isGone) void controller.close();
    },
  );

  const Steps = (steps: {
    type: "move" | "size";
    onStep: (across: TileStep, down: TileStep, event: Event) => void;
  }) => (
    <Menu.Sub>
      <Menu.SubTrigger>{t(`dashboardGrid.${steps.type}`)}</Menu.SubTrigger>
      <Menu.SubContent>
        <For each={tileSteps(steps.type, props.place.isStacked)}>
          {([label, across, down]) => (
            <Menu.Item
              closeOnSelect={false}
              onSelect={(event) => steps.onStep(across, down, event)}
            >
              {t(label)}
            </Menu.Item>
          )}
        </For>
      </Menu.SubContent>
    </Menu.Sub>
  );

  return (
    <Menu.Root controller={controller} onOpenChange={(open) => !open && props.onClose()}>
      <Menu.Content anchor={props.place.anchor} align="end" finalFocus={() => props.finalFocus()}>
        <Steps type="move" onStep={(x, y, event) => props.onMove(x, y, event)} />
        <Steps type="size" onStep={(width, height, event) => props.onSize(width, height, event)} />
        <Menu.Separator />
        <Menu.Item destructive onSelect={(event) => props.onRemove(event)}>
          {t("dashboardGrid.remove")}
        </Menu.Item>
      </Menu.Content>
    </Menu.Root>
  );
}
