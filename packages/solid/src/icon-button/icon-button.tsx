import { merge, omit } from "solid-js";
import type { IconSource } from "@culmen/icons";
import { Button, type ButtonProps } from "../button/button.tsx";
import { Icon } from "../icon/icon.tsx";
import { createHint } from "./hint.tsx";

export interface IconButtonProps extends Omit<
  ButtonProps,
  "children" | "aria-label" | "startIcon" | "endIcon"
> {
  icon: IconSource;
  "aria-label": string;
  tooltip?: string | false;
}

export function IconButton(props: IconButtonProps) {
  const merged = merge({ variant: "ghost", size: "md" } as const, props);
  const rest = omit(merged, "icon", "class", "tooltip", "ref");
  const hint = createHint(() =>
    merged.tooltip === false ? undefined : merged.tooltip || merged["aria-label"],
  );
  return (
    <>
      <Button {...rest} ref={[merged.ref, hint.ref]} class={["culmen-icon-button", merged.class]}>
        <Icon icon={merged.icon} size={merged.size} decorative />
      </Button>
      {hint.view()}
    </>
  );
}
