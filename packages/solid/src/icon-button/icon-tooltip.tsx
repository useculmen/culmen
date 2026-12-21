import { Tooltip } from "../tooltip/tooltip.tsx";

export interface IconTooltipProps {
  anchor: HTMLElement;
  open: boolean;
  onClose: () => void;
  text: string;
}

export function IconTooltip(props: IconTooltipProps) {
  return (
    <Tooltip.Root open={props.open} onOpenChange={(open) => !open && props.onClose()}>
      <Tooltip.Content anchor={props.anchor} aria-hidden="true">
        {props.text}
      </Tooltip.Content>
    </Tooltip.Root>
  );
}
