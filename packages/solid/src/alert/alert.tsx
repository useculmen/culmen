import { merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/alert";

type AlertSpecProps = SpecProps<typeof spec>;

export type AlertVariant = NonNullable<AlertSpecProps["variant"]>;

export interface AlertRootProps
  extends AlertSpecProps, Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof AlertSpecProps> {}
export type AlertPartProps = JSX.HTMLAttributes<HTMLDivElement>;

function Root(props: AlertRootProps) {
  const merged = merge({ variant: "neutral" } as const, props);
  const rest = omit(merged, "variant", "class");
  return <div {...rest} class={["culmen-alert", merged.class]} data-variant={merged.variant} />;
}

function Title(props: AlertPartProps) {
  const rest = omit(props, "class");
  return <div {...rest} class={["culmen-alert__title", props.class]} />;
}

function Description(props: AlertPartProps) {
  const rest = omit(props, "class");
  return <div {...rest} class={["culmen-alert__description", props.class]} />;
}

export const Alert = { Root, Title, Description };
