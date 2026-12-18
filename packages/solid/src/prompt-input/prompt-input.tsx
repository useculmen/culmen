import { createSignal, merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/prompt-input";

type PromptInputSpecProps = SpecProps<typeof spec>;

export interface PromptInputProps
  extends
    PromptInputSpecProps,
    Omit<
      JSX.TextareaHTMLAttributes<HTMLTextAreaElement>,
      keyof PromptInputSpecProps | "value" | "onSubmit" | "children"
    > {
  "aria-label": string;
  defaultValue?: string;
  submitLabel?: string;
  stopLabel?: string;
  onValueChange?: (value: string) => void;
  onSubmit?: (prompt: string) => void;
  onStop?: () => void;
}

export function PromptInput(props: PromptInputProps) {
  const merged = merge(
    {
      streaming: false,
      disabled: false,
      defaultValue: "",
      submitLabel: "Send",
      stopLabel: "Stop",
    } as const,
    props,
  );
  const rest = omit(
    merged,
    "streaming",
    "disabled",
    "defaultValue",
    "submitLabel",
    "stopLabel",
    "onValueChange",
    "onSubmit",
    "onStop",
    "class",
  );
  const [draft, setDraft] = createSignal(merged.defaultValue);
  let field!: HTMLTextAreaElement;

  const send = () => {
    const prompt = draft();
    if (merged.streaming || merged.disabled || prompt.trim() === "") return;
    merged.onSubmit?.(prompt);
    setDraft("");
    field.value = "";
    merged.onValueChange?.("");
  };

  return (
    <form
      class={["culmen-prompt-input", merged.class]}
      data-streaming={merged.streaming ? "" : undefined}
      onSubmit={(event) => {
        event.preventDefault();
        if (merged.streaming) merged.onStop?.();
        else send();
      }}
    >
      <textarea
        {...rest}
        ref={field}
        class="culmen-prompt-input__field"
        name="prompt"
        rows="1"
        disabled={merged.disabled}
        value={draft()}
        onInput={(event) => {
          setDraft(event.currentTarget.value);
          merged.onValueChange?.(event.currentTarget.value);
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
          event.preventDefault();
          send();
        }}
      />
      <div class="culmen-prompt-input__actions">
        <button class="culmen-prompt-input__submit" type="submit" disabled={merged.disabled}>
          {merged.streaming ? merged.stopLabel : merged.submitLabel}
        </button>
      </div>
    </form>
  );
}
