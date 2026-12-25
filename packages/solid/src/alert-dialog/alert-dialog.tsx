import { omit, type ComponentProps } from "solid-js";
import type { JSX } from "@solidjs/web";
import { ignoreEarlierEnter } from "@culmen/core/controls";
import { withButtonLook, type ButtonLookProps } from "../button/button-look.tsx";
import {
  AlertDialog as AlertDialogRoot,
  AlertDialogClose as AlertDialogClosePart,
  AlertDialogContent as AlertDialogContentPart,
  AlertDialogDescription as AlertDialogDescriptionPart,
  AlertDialogTitle as AlertDialogTitlePart,
  AlertDialogTrigger as AlertDialogTriggerPart,
} from "@ui-sdk/solid/alert-dialog";
import { attributeChanges } from "../change.ts";
import { ScrollBody, type ScrollBodyProps } from "../scroll-body.tsx";

export type AlertDialogRootProps = ComponentProps<typeof AlertDialogRoot>;

export interface AlertDialogContentProps extends Omit<
  ComponentProps<typeof AlertDialogContentPart>,
  "class" | "render"
> {
  class?: string;
}

export type AlertDialogTriggerProps = ButtonLookProps<
  ComponentProps<typeof AlertDialogTriggerPart>
>;

export type AlertDialogCloseProps = ButtonLookProps<ComponentProps<typeof AlertDialogClosePart>>;

type AlertDialogTitleProps = ComponentProps<typeof AlertDialogTitlePart>;

export interface AlertDialogTextProps extends Omit<
  AlertDialogTitleProps,
  "class" | "render" | "children"
> {
  class?: string;
  children: AlertDialogTitleProps["children"];
}

export type AlertDialogBodyProps = ScrollBodyProps;

export interface AlertDialogActionsProps extends JSX.HTMLAttributes<HTMLDivElement> {
  class?: string;
}

const Trigger: (props: AlertDialogTriggerProps) => JSX.Element =
  withButtonLook(AlertDialogTriggerPart);

const Close: (props: AlertDialogCloseProps) => JSX.Element = withButtonLook(AlertDialogClosePart);

function Content(props: AlertDialogContentProps) {
  const rest = omit(props, "class");
  return (
    <AlertDialogContentPart
      {...rest}
      ref={[ignoreEarlierEnter, props.ref]}
      class={["culmen-alert-dialog", props.class]}
    />
  );
}

function Title(props: AlertDialogTextProps) {
  const rest = omit(props, "class");
  return <AlertDialogTitlePart {...rest} class={["culmen-alert-dialog__title", props.class]} />;
}

function Description(props: AlertDialogTextProps) {
  const rest = omit(props, "class");
  return (
    <AlertDialogDescriptionPart
      {...rest}
      class={["culmen-alert-dialog__description", props.class]}
    />
  );
}

function Body(props: AlertDialogBodyProps) {
  return <ScrollBody {...props} part="culmen-alert-dialog__body" />;
}

function Actions(props: AlertDialogActionsProps) {
  const rest = omit(props, "class");
  return <div {...rest} class={["culmen-alert-dialog__actions", props.class]} />;
}

function Root(props: AlertDialogRootProps) {
  return <AlertDialogRoot {...attributeChanges(props, "onOpenChange")} />;
}

export const AlertDialog = {
  Root,
  Trigger,
  Content,
  Title,
  Description,
  Body,
  Actions,
  Close,
};
