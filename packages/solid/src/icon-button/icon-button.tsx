import { merge, omit } from "solid-js";
import type { IconName } from "@culmen/icons";
import { Button, type ButtonProps } from "../button/button.tsx";
import { Icon } from "../icon/icon.tsx";

export interface IconButtonProps extends Omit<ButtonProps, "children" | "aria-label"> {
  icon: IconName;
  "aria-label": string;
}

export function IconButton(props: IconButtonProps) {
  const merged = merge({ variant: "ghost", size: "md" } as const, props);
  const rest = omit(merged, "icon", "class");
  return (
    <Button {...rest} class={["culmen-icon-button", merged.class]}>
      <Icon name={merged.icon} size={merged.size} decorative />
    </Button>
  );
}
