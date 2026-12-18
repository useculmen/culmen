import { merge, omit, type ComponentProps } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type buttonSpec from "@culmen/core/specs/button";
import type spec from "@culmen/core/specs/dialog";
import {
  Dialog as DialogRoot,
  DialogClose as DialogClosePart,
  DialogContent as DialogContentPart,
  DialogDescription as DialogDescriptionPart,
  DialogTitle as DialogTitlePart,
  DialogTrigger as DialogTriggerPart,
} from "@ui-sdk/solid/dialog";

type DialogSpecProps = SpecProps<typeof spec>;
type ButtonLook = Pick<SpecProps<typeof buttonSpec>, "variant" | "size">;

export type DialogSize = NonNullable<DialogSpecProps["size"]>;

export type DialogRootProps = ComponentProps<typeof DialogRoot>;

export interface DialogContentProps
  extends DialogSpecProps, Omit<ComponentProps<typeof DialogContentPart>, "class" | "render"> {
  class?: string;
}

export interface DialogTriggerProps
  extends ButtonLook, Omit<ComponentProps<typeof DialogTriggerPart>, "class" | "render" | "size"> {
  class?: string;
}

export interface DialogCloseProps
  extends ButtonLook, Omit<ComponentProps<typeof DialogClosePart>, "class" | "render" | "size"> {
  class?: string;
}

export interface DialogTextProps {
  class?: string;
  children: ComponentProps<typeof DialogTitlePart>["children"];
}

export interface DialogActionsProps extends JSX.HTMLAttributes<HTMLDivElement> {
  class?: string;
}

function Trigger(props: DialogTriggerProps) {
  const rest = omit(props, "variant", "size", "class");
  return (
    <DialogTriggerPart
      {...rest}
      class={["culmen-button", props.class]}
      data-variant={props.variant ?? "solid"}
      data-size={props.size ?? "md"}
    />
  );
}

function Close(props: DialogCloseProps) {
  const rest = omit(props, "variant", "size", "class");
  return (
    <DialogClosePart
      {...rest}
      class={["culmen-button", props.class]}
      data-variant={props.variant ?? "solid"}
      data-size={props.size ?? "md"}
    />
  );
}

function Content(props: DialogContentProps) {
  const merged = merge({ size: "md" } as const, props);
  const rest = omit(merged, "size", "class");
  return (
    <DialogContentPart {...rest} class={["culmen-dialog", merged.class]} data-size={merged.size} />
  );
}

function Title(props: DialogTextProps) {
  return (
    <DialogTitlePart class={["culmen-dialog__title", props.class]}>
      {props.children}
    </DialogTitlePart>
  );
}

function Description(props: DialogTextProps) {
  return (
    <DialogDescriptionPart class={["culmen-dialog__description", props.class]}>
      {props.children}
    </DialogDescriptionPart>
  );
}

function Actions(props: DialogActionsProps) {
  const rest = omit(props, "class");
  return <div {...rest} class={["culmen-dialog__actions", props.class]} />;
}

export const Dialog = {
  Root: DialogRoot,
  Trigger,
  Content,
  Title,
  Description,
  Actions,
  Close,
};
