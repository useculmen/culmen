import { omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { IconButtonProps } from "../icon-button/icon-button.tsx";
import { announceCopy, CopyControl } from "../copy-control.tsx";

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
    <CopyControl {...rest} class={["culmen-copy-button", props.class]} onStatus={announceCopy} />
  );
}
