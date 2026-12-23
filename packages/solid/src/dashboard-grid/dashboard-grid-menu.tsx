import { dashboardGridMessages } from "@culmen/core";
import type { TileStep } from "@culmen/core/engines/dashboard";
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

const moves = [
  ["dashboardGrid.moveUp", 0, -1],
  ["dashboardGrid.moveDown", 0, 1],
  ["dashboardGrid.moveLeft", -1, 0],
  ["dashboardGrid.moveRight", 1, 0],
] as const;

const sizes = [
  ["dashboardGrid.wider", 1, 0],
  ["dashboardGrid.narrower", -1, 0],
  ["dashboardGrid.taller", 0, 1],
  ["dashboardGrid.shorter", 0, -1],
] as const;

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
    title: "dashboardGrid.move" | "dashboardGrid.size";
    steps: typeof moves | typeof sizes;
    onStep: (across: TileStep, down: TileStep, event: Event) => void;
  }) => (
    <Menu.Sub>
      <Menu.SubTrigger>{t(steps.title)}</Menu.SubTrigger>
      <Menu.SubContent>
        <For each={steps.steps.filter(([, across]) => across === 0 || !props.place.isStacked)}>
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
        <Steps
          title="dashboardGrid.move"
          steps={moves}
          onStep={(x, y, event) => props.onMove(x, y, event)}
        />
        <Steps
          title="dashboardGrid.size"
          steps={sizes}
          onStep={(width, height, event) => props.onSize(width, height, event)}
        />
        <Menu.Separator />
        <Menu.Item destructive onSelect={(event) => props.onRemove(event)}>
          {t("dashboardGrid.remove")}
        </Menu.Item>
      </Menu.Content>
    </Menu.Root>
  );
}
