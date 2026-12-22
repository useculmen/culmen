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
import type { ButtonLook } from "../button/types.ts";

type DialogSpecProps = SpecProps<typeof spec>;

type ButtonPart<P> = ButtonLook &
  Omit<P, "className" | "render" | "size"> & { className?: string | undefined };

export type DialogSize = NonNullable<DialogSpecProps["size"]>;

export type DialogRootProps = DialogProps;

export type DialogTriggerProps = ButtonPart<ComponentProps<typeof DialogTrigger>>;

export type DialogCloseProps = ButtonPart<ComponentProps<typeof DialogClose>>;

export interface DialogContentProps
  extends DialogSpecProps, Omit<ComponentProps<typeof DialogContent>, "className" | "render"> {
  className?: string | undefined;
  closeLabel?: string;
}

export interface DialogTextProps {
  className?: string | undefined;
  children: ComponentProps<typeof DialogTitle>["children"];
}

export type DialogActionsProps = ComponentPropsWithRef<"div">;
