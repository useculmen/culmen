import type { Annotation, ChangeDetails, NewAnnotation } from "@culmen/core";
import type { ComponentPropsWithRef, ReactNode } from "react";

export type AnnotationsCurrentReason = "item-press" | "passage-press";

export type SettleReason = "resolve-press" | "reopen-press";

export type AddHandler<New> = (comment: New, details: ChangeDetails<"add-press">) => void;

export type SettleHandler = (id: string, details: ChangeDetails<SettleReason>) => void;

export interface AnnotationsProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  items: readonly Annotation[];
  children: ReactNode;
  current?: string | null | undefined;
  defaultCurrent?: string | null | undefined;
  onCurrentChange?:
    | ((current: string | null, details: ChangeDetails<AnnotationsCurrentReason>) => void)
    | undefined;
  onAdd?: AddHandler<NewAnnotation> | undefined;
  onResolve?: SettleHandler | undefined;
  onReopen?: SettleHandler | undefined;
}
