import { merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/split-view";

type SplitViewSpecProps = SpecProps<typeof spec>;

export interface SplitViewRootProps
  extends SplitViewSpecProps, Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof SplitViewSpecProps> {}

export type SplitViewPaneProps = JSX.HTMLAttributes<HTMLDivElement>;

function Root(props: SplitViewRootProps) {
  const merged = merge({ open: false } as const, props);
  const rest = omit(merged, "open", "class");
  return (
    <div
      {...rest}
      class={["culmen-split-view", merged.class]}
      data-open={merged.open ? "" : undefined}
    />
  );
}

const pane = (name: string) => (props: SplitViewPaneProps) => {
  const rest = omit(props, "class");
  return <div {...rest} class={[name, props.class]} />;
};

export const SplitView = {
  Root,
  List: pane("culmen-split-view__list"),
  Detail: pane("culmen-split-view__detail"),
};
