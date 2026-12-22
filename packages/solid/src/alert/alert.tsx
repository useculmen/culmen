import { children, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { alertIcons, type SpecProps } from "@culmen/core";
import { isShown } from "../shown.ts";
import type spec from "@culmen/core/specs/alert";
import type { IconSource } from "@culmen/icons";
import { Icon } from "../icon/icon.tsx";

type AlertSpecProps = SpecProps<typeof spec>;

export type AlertVariant = NonNullable<AlertSpecProps["variant"]>;

export interface AlertRootProps
  extends AlertSpecProps, Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof AlertSpecProps> {
  icon?: IconSource | false;
}
export type AlertPartProps = JSX.HTMLAttributes<HTMLDivElement>;

function Root(props: AlertRootProps) {
  const merged = merge({ variant: "neutral" } as const, props);
  const rest = omit(merged, "variant", "icon", "class", "children");
  const icon = () =>
    merged.icon === false ? undefined : (merged.icon ?? alertIcons[merged.variant]);
  return (
    <div {...rest} class={["culmen-alert", merged.class]} data-variant={merged.variant}>
      <Show when={icon()}>
        {(source) => <Icon icon={source()} class="culmen-alert__icon" decorative />}
      </Show>
      {merged.children}
    </div>
  );
}

function Title(props: AlertPartProps) {
  const rest = omit(props, "class");
  return <div {...rest} class={["culmen-alert__title", props.class]} />;
}

function Description(props: AlertPartProps) {
  const rest = omit(props, "class");
  return <div {...rest} class={["culmen-alert__description", props.class]} />;
}

export interface AlertProps extends Omit<AlertRootProps, "title" | "children"> {
  title: JSX.Element;
  description?: JSX.Element;
}

function WholeAlert(props: AlertProps) {
  const rest = omit(props, "title", "description");
  const description = children(() => props.description);
  return (
    <Root {...rest}>
      <Title>{props.title}</Title>
      <Show when={isShown(description())}>
        <Description>{description()}</Description>
      </Show>
    </Root>
  );
}

export const Alert = Object.assign(WholeAlert, { Root, Title, Description });
