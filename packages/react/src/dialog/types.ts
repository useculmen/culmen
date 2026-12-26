import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/dialog";
import type {
  DialogClose,
  DialogContent,
  DialogProps,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog";
import type { ComponentProps, ComponentPropsWithRef } from "react";
import type { ButtonPart } from "../button/types.ts";

type DialogSpecProps = SpecProps<typeof spec>;

export type DialogSize = NonNullable<DialogSpecProps["size"]>;

export type DialogRootProps = DialogProps;

export type DialogTriggerProps = ButtonPart<ComponentProps<typeof DialogTrigger>>;

export type DialogCloseProps = ButtonPart<ComponentProps<typeof DialogClose>>;

export interface DialogContentProps
  extends DialogSpecProps, Omit<ComponentProps<typeof DialogContent>, "className" | "render"> {
  className?: string | undefined;
  closeLabel?: string;
}

type DialogTitleProps = ComponentProps<typeof DialogTitle>;

export interface DialogTextProps extends Omit<
  DialogTitleProps,
  "className" | "render" | "children"
> {
  className?: string | undefined;
  children: DialogTitleProps["children"];
}

export type DialogActionsProps = ComponentPropsWithRef<"div">;

export type DialogBodyProps = ComponentPropsWithRef<"div">;
