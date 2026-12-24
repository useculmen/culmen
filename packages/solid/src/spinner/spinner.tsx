import { merge, omit, onSettled } from "solid-js";
import type { JSX } from "@solidjs/web";
import { announceContents, loaderDelay, muteLiveRegion, type SpecProps } from "@culmen/core";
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
  const rest = omit(merged, "size", "label", "class", "ref");
  let root!: HTMLSpanElement;
  onSettled(() => {
    muteLiveRegion(root);
    let withdraw: (() => void) | undefined;
    const timer = setTimeout(() => {
      if (root.closest("[aria-hidden='true'], [inert]")) return;
      withdraw = announceContents(root, () => ({ priority: "whenever", topic: "spinner" }));
    }, loaderDelay);
    return () => {
      clearTimeout(timer);
      withdraw?.();
    };
  });
  return (
    <span
      {...rest}
      ref={[merged.ref, (element) => (root = element)]}
      class={["culmen-spinner", merged.class]}
      role="status"
      data-size={merged.size}
    >
      <span class="culmen-spinner__label">{merged.label}</span>
    </span>
  );
}
