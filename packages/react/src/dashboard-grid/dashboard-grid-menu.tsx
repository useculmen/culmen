"use client";

import { dashboardGridMessages } from "@culmen/core";
import { tileSteps, type TileStep } from "@culmen/core/engines/dashboard";
import { useMessages } from "../locale/locale.tsx";
import { AnchoredMenu, type AnchoredMenuProps } from "../menu/anchored-menu.tsx";
import { Item, Separator, Sub, SubContent, SubTrigger } from "../menu/menu.tsx";

type OnStep = (across: TileStep, down: TileStep, event: Event) => void;

export interface DashboardGridMenuProps extends Pick<
  AnchoredMenuProps,
  "anchor" | "focus" | "onClose" | "finalFocus"
> {
  isStacked: boolean;
  onMove: OnStep;
  onSize: OnStep;
  onRemove: (event: Event) => void;
}

function Steps({
  type,
  isStacked,
  onStep,
}: {
  type: "move" | "size";
  isStacked: boolean;
  onStep: OnStep;
}) {
  const { t } = useMessages(dashboardGridMessages);
  return (
    <Sub>
      <SubTrigger>{t(`dashboardGrid.${type}`)}</SubTrigger>
      <SubContent>
        {tileSteps(type, isStacked).map(([label, across, down]) => (
          <Item key={label} closeOnSelect={false} onSelect={(event) => onStep(across, down, event)}>
            {t(label)}
          </Item>
        ))}
      </SubContent>
    </Sub>
  );
}

export function DashboardGridMenu({
  isStacked,
  onMove,
  onSize,
  onRemove,
  ...rest
}: DashboardGridMenuProps) {
  const { t } = useMessages(dashboardGridMessages);
  return (
    <AnchoredMenu {...rest} align="end">
      <Steps type="move" isStacked={isStacked} onStep={onMove} />
      <Steps type="size" isStacked={isStacked} onStep={onSize} />
      <Separator />
      <Item destructive onSelect={onRemove}>
        {t("dashboardGrid.remove")}
      </Item>
    </AnchoredMenu>
  );
}
