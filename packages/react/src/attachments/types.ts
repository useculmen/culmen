import type { Attachment, ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/attachments";
import type { ComponentPropsWithRef } from "react";

type AttachmentsSpecProps = SpecProps<typeof spec>;

export interface AttachmentsProps
  extends
    AttachmentsSpecProps,
    Omit<ComponentPropsWithRef<"div">, keyof AttachmentsSpecProps | "children"> {
  attachments: readonly Attachment[];
  onOpen?: ((id: string) => void) | undefined;
  showText?: ((attachment: Attachment) => ((event: MouseEvent) => void) | undefined) | undefined;
  onRemove?: ((id: string, details: ChangeDetails<"remove-press">) => void) | undefined;
  label?: string | undefined;
  removeLabel?: ((name: string) => string) | undefined;
}
