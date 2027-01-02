import type {
  Attachment,
  AttachmentRejection,
  ChangeDetails,
  EmojiGroup,
  InlineCompletionProvider,
  Model,
  PromptChoices,
  PromptEffort,
  PromptValue,
  QueuedPrompt,
  SpecProps,
} from "@culmen/core";
import type {
  PromptEditorChangeReason,
  PromptImprover,
  PromptOptionSource,
  PromptSendOption,
  PromptTemplateSource,
  PromptTool,
} from "@culmen/core/engines/prompt";
import type spec from "@culmen/core/specs/prompt-editor";
import type { ComponentPropsWithRef, ReactNode } from "react";

type PromptEditorSpecProps = SpecProps<typeof spec>;

export interface PromptEditorProps
  extends
    PromptEditorSpecProps,
    Omit<
      ComponentPropsWithRef<"div">,
      keyof PromptEditorSpecProps | "defaultValue" | "onSubmit" | "children"
    > {
  "aria-label": string;
  placeholder?: string | undefined;
  value?: PromptValue | undefined;
  defaultValue?: PromptValue | undefined;
  onValueChange?:
    | ((value: PromptValue, details: ChangeDetails<PromptEditorChangeReason>) => void)
    | undefined;
  onSubmit?: ((value: PromptValue, text: string, choices: PromptChoices) => void) | undefined;
  onStop?: (() => void) | undefined;
  queue?: readonly QueuedPrompt[] | undefined;
  onQueue?: ((value: PromptValue, text: string, choices: PromptChoices) => void) | undefined;
  onRemoveQueued?: ((id: string, details: ChangeDetails<"remove-press">) => void) | undefined;
  onEditQueued?: ((id: string) => void) | undefined;
  onSendQueued?: ((id: string) => void) | undefined;
  onQueueOrderChange?: ((order: string[], details: ChangeDetails) => void) | undefined;
  onSteer?: ((value: PromptValue, text: string, choices: PromptChoices) => void) | undefined;
  whileStreaming?: "queue" | "steer" | undefined;
  submitShortcut?: "enter" | "mod+enter" | undefined;
  transcribe?: ((sound: Blob, duration: number) => Promise<string>) | undefined;
  dictate?:
    | ((sound: AsyncIterable<Blob>, signal: AbortSignal) => AsyncIterable<string>)
    | undefined;
  improve?: PromptImprover | undefined;
  tools?: readonly PromptTool[] | undefined;
  activeTools?: readonly string[] | undefined;
  defaultActiveTools?: readonly string[] | undefined;
  onActiveToolsChange?: ((ids: string[], details: ChangeDetails) => void) | undefined;
  sendOptions?: readonly PromptSendOption[] | undefined;
  formatting?: boolean | "open" | undefined;
  history?: readonly PromptValue[] | undefined;
  suggestions?: readonly string[] | undefined;
  mentions?: PromptOptionSource | undefined;
  commands?: PromptOptionSource | undefined;
  templates?: PromptTemplateSource | undefined;
  attachments?: readonly Attachment[] | undefined;
  accept?: string | undefined;
  maxFiles?: number | undefined;
  maxFileSize?: number | undefined;
  maxPasteLength?: number | undefined;
  onAttach?: ((files: File[]) => void) | undefined;
  onReject?: ((rejected: AttachmentRejection<File>[]) => void) | undefined;
  onRemoveAttachment?: ((id: string, details: ChangeDetails<"remove-press">) => void) | undefined;
  emoji?: boolean | (() => Promise<readonly EmojiGroup[]>) | undefined;
  models?: readonly Model[] | undefined;
  model?: string | undefined;
  onModelChange?: ((model: string, details: ChangeDetails) => void) | undefined;
  efforts?: readonly PromptEffort[] | undefined;
  effort?: string | undefined;
  onEffortChange?: ((effort: string, details: ChangeDetails) => void) | undefined;
  submitLabel?: string | undefined;
  stopLabel?: string | undefined;
  attachLabel?: string | undefined;
  modelLabel?: string | undefined;
  effortLabel?: string | undefined;
  removeFileLabel?: ((name: string) => string) | undefined;
  complete?: InlineCompletionProvider | undefined;
  completionDelay?: number | undefined;
  completionLabel?: ((text: string) => string) | undefined;
  start?: ReactNode;
  end?: ReactNode;
}
