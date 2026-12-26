import { omit, type Component } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/button";

export type ButtonLook = Pick<SpecProps<typeof spec>, "variant" | "danger" | "size">;

export type ButtonLookProps<P> = ButtonLook &
  Omit<P, "class" | "render" | "size"> & { class?: JSX.HTMLAttributes<HTMLElement>["class"] };

export function withButtonLook<P extends object>(Part: Component<P>) {
  return (props: ButtonLookProps<P>) => {
    const rest = omit(props, "variant", "danger", "size", "class");
    return (
      <Part
        {...(rest as unknown as P)}
        class={["culmen-button", props.class]}
        data-variant={props.variant ?? "solid"}
        data-danger={props.danger ? "" : undefined}
        data-size={props.size ?? "md"}
      />
    );
  };
}
