import { Show, merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/button";
import type { IconSource } from "@culmen/icons";
import { Icon } from "../icon/icon.tsx";

type ButtonSpecProps = SpecProps<typeof spec>;

export type ButtonVariant = NonNullable<ButtonSpecProps["variant"]>;
export type ButtonSize = NonNullable<ButtonSpecProps["size"]>;

export interface ButtonProps
  extends
    ButtonSpecProps,
    Omit<
      JSX.ButtonHTMLAttributes<HTMLButtonElement>,
      keyof ButtonSpecProps | "onClick" | "children"
    > {
  onClick?: (event: MouseEvent & { currentTarget: HTMLButtonElement }) => void;
  startIcon?: IconSource;
  endIcon?: IconSource;
  children: JSX.Element;
}

export function Button(props: ButtonProps) {
  const merged = merge(
    {
      variant: "solid",
      size: "md",
      type: "button",
      loading: false,
      danger: false,
      disabled: false,
    } as const,
    props,
  );
  const rest = omit(
    merged,
    "variant",
    "danger",
    "size",
    "startIcon",
    "endIcon",
    "type",
    "loading",
    "disabled",
    "onClick",
    "class",
    "children",
  );
  return (
    <button
      {...rest}
      type={merged.type}
      class={["culmen-button", merged.class]}
      data-variant={merged.variant}
      data-danger={merged.danger ? "" : undefined}
      data-size={merged.size}
      data-loading={merged.loading ? "" : undefined}
      disabled={merged.disabled}
      aria-disabled={merged.loading ? "true" : merged["aria-disabled"]}
      onClick={(event) => {
        if (merged.loading) {
          event.preventDefault();
          return;
        }
        merged.onClick?.(event);
      }}
    >
      <Show when={merged.startIcon}>
        {(icon) => <Icon icon={icon()} class="culmen-button__icon" decorative />}
      </Show>
      <span class="culmen-button__label">{merged.children}</span>
      <Show when={merged.endIcon}>
        {(icon) => <Icon icon={icon()} class="culmen-button__icon" decorative />}
      </Show>
    </button>
  );
}
