import type {
  AttachmentRejection,
  ChangeDetails,
  PromptOption,
  QueuedPrompt,
  SpecProps,
} from "@culmen/core";
import type spec from "@culmen/core/specs/prompt-input";
import type { ComponentPropsWithRef } from "react";

type PromptInputSpecProps = SpecProps<typeof spec>;

export interface PromptModel {
  value: string;
  label: string;
}

export interface PromptInputProps
  extends
    PromptInputSpecProps,
    Omit<
      ComponentPropsWithRef<"textarea">,
      keyof PromptInputSpecProps | "value" | "defaultValue" | "onSubmit" | "children"
    > {
  "aria-label": string;
  defaultValue?: string | undefined;
  submitLabel?: string | undefined;
  stopLabel?: string | undefined;
  attachable?: boolean | undefined;
  accept?: string | undefined;
  maxFiles?: number | undefined;
  maxFileSize?: number | undefined;
  attachLabel?: string | undefined;
  removeFileLabel?: ((name: string) => string) | undefined;
  commands?: readonly PromptOption[] | undefined;
  mentions?: readonly PromptOption[] | undefined;
  optionsLabel?: string | undefined;
  models?: readonly PromptModel[] | undefined;
  model?: string | undefined;
  modelLabel?: string | undefined;
  onModelChange?: ((model: string, details: ChangeDetails) => void) | undefined;
  onValueChange?: ((value: string, details: ChangeDetails) => void) | undefined;
  onSubmit?: ((prompt: string, files: readonly File[]) => void) | undefined;
  onReject?: ((rejected: AttachmentRejection<File>[]) => void) | undefined;
  onStop?: (() => void) | undefined;
  queue?: readonly QueuedPrompt[] | undefined;
  onQueue?: ((prompt: string, files: readonly File[]) => void) | undefined;
  onRemoveQueued?: ((id: string, details: ChangeDetails<"remove-press">) => void) | undefined;
}

export interface QueuedPromptsProps {
  queue: readonly QueuedPrompt[];
  disabled?: boolean | undefined;
  onRemove: ((id: string, details: ChangeDetails<"remove-press">) => void) | undefined;
  onEdit?: ((prompt: QueuedPrompt) => void) | undefined;
  onSend?: ((id: string) => void) | undefined;
  onOrderChange?: ((order: string[], event: Event) => boolean) | undefined;
}
