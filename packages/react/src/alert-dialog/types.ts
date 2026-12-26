import type {
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogProps,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@ui-sdk/react/alert-dialog";
import type { ComponentProps, ComponentPropsWithRef } from "react";
import type { ButtonPart } from "../button/types.ts";
import type { Classed } from "../classes.ts";

export type AlertDialogRootProps = AlertDialogProps;

export type AlertDialogContentProps = Classed<ComponentProps<typeof AlertDialogContent>>;

export type AlertDialogTriggerProps = ButtonPart<ComponentProps<typeof AlertDialogTrigger>>;

export type AlertDialogCloseProps = ButtonPart<ComponentProps<typeof AlertDialogClose>>;

type AlertDialogTitleProps = ComponentProps<typeof AlertDialogTitle>;

export interface AlertDialogTextProps extends Omit<
  AlertDialogTitleProps,
  "className" | "render" | "children"
> {
  className?: string | undefined;
  children: AlertDialogTitleProps["children"];
}

export type AlertDialogActionsProps = ComponentPropsWithRef<"div">;

export type AlertDialogBodyProps = ComponentPropsWithRef<"div">;
