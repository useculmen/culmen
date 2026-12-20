import { merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/button";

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
  children: JSX.Element;
}

export function Button(props: ButtonProps) {
  const merged = merge(
    { variant: "solid", size: "md", type: "button", loading: false, disabled: false } as const,
    props,
  );
  const rest = omit(
    merged,
    "variant",
    "size",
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
      <span class="culmen-button__label">{merged.children}</span>
    </button>
  );
}
