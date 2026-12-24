import { Show, merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/button-link";
import type { IconSource } from "@culmen/icons";
import { Icon } from "../icon/icon.tsx";

type ButtonLinkSpecProps = SpecProps<typeof spec>;

export interface ButtonLinkProps
  extends
    ButtonLinkSpecProps,
    Omit<JSX.AnchorHTMLAttributes<HTMLAnchorElement>, keyof ButtonLinkSpecProps | "children"> {
  href: string;
  startIcon?: IconSource;
  endIcon?: IconSource;
  children: JSX.Element;
}

export function ButtonLink(props: ButtonLinkProps) {
  const merged = merge({ variant: "solid", size: "md" } as const, props);
  const rest = omit(merged, "variant", "size", "startIcon", "endIcon", "class", "children");
  return (
    <a
      {...rest}
      class={["culmen-button", "culmen-button-link", merged.class]}
      data-variant={merged.variant}
      data-size={merged.size}
    >
      <Show when={merged.startIcon}>
        {(icon) => <Icon icon={icon()} class="culmen-button__icon" decorative />}
      </Show>
      <span class="culmen-button__label">{merged.children}</span>
      <Show when={merged.endIcon}>
        {(icon) => <Icon icon={icon()} class="culmen-button__icon" decorative />}
      </Show>
    </a>
  );
}
