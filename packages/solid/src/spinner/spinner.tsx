import { merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/spinner";

type SpinnerSpecProps = SpecProps<typeof spec>;

export type SpinnerSize = NonNullable<SpinnerSpecProps["size"]>;

export interface SpinnerProps
  extends
    SpinnerSpecProps,
    Omit<JSX.HTMLAttributes<HTMLSpanElement>, keyof SpinnerSpecProps | "children"> {
  label: string;
}

export function Spinner(props: SpinnerProps) {
  const merged = merge({ size: "md" } as const, props);
  const rest = omit(merged, "size", "label", "class");
  return (
    <span {...rest} class={["culmen-spinner", merged.class]} role="status" data-size={merged.size}>
      <span class="culmen-spinner__label">{merged.label}</span>
    </span>
  );
}
