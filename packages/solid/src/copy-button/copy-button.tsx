import { omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import { announce } from "@culmen/core";
import type { IconButtonProps } from "../icon-button/icon-button.tsx";
import { CopyControl } from "../copy-control.tsx";

export interface CopyButtonProps extends Omit<
  IconButtonProps,
  "icon" | "aria-label" | "children" | "type"
> {
  value: string;
  label?: string | undefined;
  copiedLabel?: string | undefined;
  children?: JSX.Element;
  onCopied?: (value: string) => void;
}

export function CopyButton(props: CopyButtonProps) {
  const rest = omit(props, "class");
  return (
    <CopyControl
      {...rest}
      class={["culmen-copy-button", props.class]}
      onStatus={(text, isRefused, button) => {
        if (text)
          announce(text, {
            from: button,
            priority: isRefused ? "now" : "next",
            level: isRefused ? "quiet" : "brief",
          });
      }}
    />
  );
}
