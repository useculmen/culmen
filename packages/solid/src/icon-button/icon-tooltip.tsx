import { Tooltip, type TooltipContentProps } from "../tooltip/tooltip.tsx";

export type HintPlacement = Pick<TooltipContentProps, "side" | "sideOffset">;

export interface IconTooltipProps extends HintPlacement {
  anchor: HTMLElement;
  open: boolean;
  onClose: () => void;
  text: string;
}

export function IconTooltip(props: IconTooltipProps) {
  return (
    <Tooltip.Root open={props.open} onOpenChange={(open) => !open && props.onClose()}>
      <Tooltip.Content
        side={props.side ?? "top"}
        sideOffset={props.sideOffset ?? 6}
        anchor={props.anchor}
        aria-hidden="true"
      >
        {props.text}
      </Tooltip.Content>
    </Tooltip.Root>
  );
}
