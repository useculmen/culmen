import { merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/stat";

type StatSpecProps = SpecProps<typeof spec>;

export type StatTone = NonNullable<StatSpecProps["tone"]>;

export interface StatRootProps
  extends StatSpecProps, Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof StatSpecProps> {}

export type StatPartProps = JSX.HTMLAttributes<HTMLDivElement>;

function Root(props: StatRootProps) {
  const merged = merge({ tone: "neutral" } as const, props);
  const rest = omit(merged, "tone", "class");
  return <div {...rest} class={["culmen-stat", merged.class]} data-tone={merged.tone} />;
}

const part = (name: string) => (props: StatPartProps) => {
  const rest = omit(props, "class");
  return <div {...rest} class={[name, props.class]} />;
};

export const Stat = {
  Root,
  Label: part("culmen-stat__label"),
  Value: part("culmen-stat__value"),
  Change: part("culmen-stat__change"),
};
