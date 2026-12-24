import { children, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { alertIcons, alertMessages, type SpecProps } from "@culmen/core";
import { isShown } from "../shown.ts";
import type spec from "@culmen/core/specs/alert";
import { closeIcon, type IconSource } from "@culmen/icons";
import { Icon } from "../icon/icon.tsx";
import { IconButton, type IconButtonProps } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";

type AlertSpecProps = SpecProps<typeof spec>;

export type AlertVariant = NonNullable<AlertSpecProps["variant"]>;

export interface AlertRootProps
  extends AlertSpecProps, Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof AlertSpecProps> {
  icon?: IconSource | false;
}
export type AlertPartProps = JSX.HTMLAttributes<HTMLDivElement>;
export interface AlertCloseProps extends Omit<IconButtonProps, "icon" | "aria-label"> {
  label?: string | undefined;
}

function Root(props: AlertRootProps) {
  const merged = merge({ variant: "neutral" } as const, props);
  const rest = omit(merged, "variant", "icon", "class", "children");
  const icon = () =>
    merged.icon === false ? undefined : (merged.icon ?? alertIcons[merged.variant]);
  return (
    <div
      {...rest}
      class={["culmen-alert", merged.class]}
      data-variant={merged.variant}
      data-own-icon={merged.icon ? "" : undefined}
    >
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

function Actions(props: AlertPartProps) {
  const rest = omit(props, "class");
  return <div {...rest} class={["culmen-alert__actions", props.class]} />;
}

function Close(props: AlertCloseProps) {
  const { t } = useMessages(alertMessages);
  const rest = omit(props, "label", "class");
  return (
    <IconButton
      size="sm"
      {...rest}
      class={["culmen-alert__close", props.class]}
      icon={closeIcon}
      aria-label={props.label ?? t("alert.close")}
    />
  );
}

export interface AlertProps extends Omit<AlertRootProps, "title" | "children"> {
  title: JSX.Element;
  description?: JSX.Element;
  actions?: JSX.Element;
  onClose?: () => void;
  closeLabel?: string;
}

function WholeAlert(props: AlertProps) {
  const rest = omit(props, "title", "description", "actions", "onClose", "closeLabel");
  const description = children(() => props.description);
  const actions = children(() => props.actions);
  return (
    <Root {...rest}>
      <Title>{props.title}</Title>
      <Show when={isShown(description())}>
        <Description>{description()}</Description>
      </Show>
      <Show when={isShown(actions())}>
        <Actions>{actions()}</Actions>
      </Show>
      <Show when={props.onClose}>
        <Close onClick={() => props.onClose?.()} label={props.closeLabel} />
      </Show>
    </Root>
  );
}

export const Alert = Object.assign(WholeAlert, { Root, Title, Description, Actions, Close });
