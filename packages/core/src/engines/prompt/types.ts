import type { IconSource } from "@culmen/icons";
import type { TokenInputValueChangeReason } from "@ui-sdk/core/token-input";
import type { Attachment, AttachmentRejection } from "../../attachments.ts";
import type { ChangeDetails } from "../../change.ts";
import type { InlineCompletionProvider, InlineCompletionRequest } from "../../completion.ts";
import type { EmojiGroup } from "../../emoji-picker.ts";
import type {
  PromptChoices,
  PromptOption,
  PromptTemplate,
  PromptValue,
  QueuedPrompt,
} from "../../prompt.ts";

export type PromptOptionSource =
  | readonly PromptOption[]
  | ((query: string, signal: AbortSignal) => Promise<readonly PromptOption[]>);

export type PromptTemplateSource =
  | readonly PromptTemplate[]
  | ((query: string, signal: AbortSignal) => Promise<readonly PromptTemplate[]>);

export type PromptEditorChangeReason =
  | TokenInputValueChangeReason
  | "submit"
  | "completion"
  | "history"
  | "suggestion"
  | "emoji"
  | "queue"
  | "dictation"
  | "improve";

export interface PromptSendOption {
  id: string;
  label: string;
  icon?: IconSource;
  disabled?: boolean;
  onSelect: (value: PromptValue, text: string) => void;
}

export interface PromptTool {
  id: string;
  label: string;
  icon?: IconSource;
  description?: string;
  disabled?: boolean;
}

export type PromptImprover = (
  request: InlineCompletionRequest,
  signal: AbortSignal,
) => AsyncIterable<string> | Promise<string>;

export interface PromptSessionOptions {
  disabled: boolean;
  streaming: boolean;
  attachments: readonly Attachment[];
  queue: readonly QueuedPrompt[];
  tools: readonly PromptTool[];
  whileStreaming: "queue" | "steer";
  submitShortcut: "enter" | "mod+enter";
  formatting: boolean | "open";
  emoji: boolean | (() => Promise<readonly EmojiGroup[]>);
  history?: readonly PromptValue[] | undefined;
  accept?: string | undefined;
  maxFiles?: number | undefined;
  maxFileSize?: number | undefined;
  maxPasteLength?: number | undefined;
  improve?: PromptImprover | undefined;
  complete?: InlineCompletionProvider | undefined;
  completionLabel?: ((text: string) => string) | undefined;
  transcribe?: ((sound: Blob, duration: number) => Promise<string>) | undefined;
  dictate?:
    | ((sound: AsyncIterable<Blob>, signal: AbortSignal) => AsyncIterable<string>)
    | undefined;
  onValueChange?:
    | ((value: PromptValue, details: ChangeDetails<PromptEditorChangeReason>) => void)
    | undefined;
  onSubmit?: ((value: PromptValue, text: string, choices: PromptChoices) => void) | undefined;
  onStop?: (() => void) | undefined;
  onQueue?: ((value: PromptValue, text: string, choices: PromptChoices) => void) | undefined;
  onSteer?: ((value: PromptValue, text: string, choices: PromptChoices) => void) | undefined;
  onEditQueued?: ((id: string) => void) | undefined;
  onAttach?: ((files: File[]) => void) | undefined;
  onReject?: ((rejected: AttachmentRejection<File>[]) => void) | undefined;
  onRemoveAttachment?: ((id: string, details: ChangeDetails<"remove-press">) => void) | undefined;
}
