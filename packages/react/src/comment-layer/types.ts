import type {
  ChangeDetails,
  CommentLayerThread,
  CommentTarget,
  NewCommentThread,
} from "@culmen/core";
import type { ComponentPropsWithRef, ReactNode } from "react";

export type CommentLayerPickingReason = "item-press" | "escape-key";

export interface CommentLayerProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  threads: readonly CommentLayerThread[];
  children: ReactNode;
  newThread?: NewCommentThread | null | undefined;
  current?: string | null | undefined;
  defaultCurrent?: string | null | undefined;
  onCurrentChange?:
    | ((current: string | null, details: ChangeDetails<"item-press">) => void)
    | undefined;
  picking?: boolean | undefined;
  defaultPicking?: boolean | undefined;
  onPickingChange?:
    | ((picking: boolean, details: ChangeDetails<CommentLayerPickingReason>) => void)
    | undefined;
  onPick?: ((target: CommentTarget, details: ChangeDetails<"item-press">) => void) | undefined;
}
