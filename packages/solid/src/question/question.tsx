import { For, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { QuestionOption, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/question";
import { Button } from "../button/button.tsx";
import { useLocale } from "../locale/locale.tsx";

type QuestionSpecProps = SpecProps<typeof spec>;

export interface QuestionProps
  extends
    QuestionSpecProps,
    Omit<
      JSX.FormHTMLAttributes<HTMLFormElement>,
      keyof QuestionSpecProps | "children" | "onSubmit"
    > {
  prompt: string;
  options: readonly QuestionOption[];
  multiple?: boolean;
  name?: string;
  submitLabel?: string;
  skipLabel?: string;
  onAnswer: (values: string[]) => void;
  onSkip?: () => void;
}

export function Question(props: QuestionProps) {
  const { t } = useLocale();
  const merged = merge({ disabled: false, multiple: false, name: "answer" } as const, props);
  const rest = omit(
    merged,
    "disabled",
    "prompt",
    "options",
    "multiple",
    "name",
    "submitLabel",
    "skipLabel",
    "onAnswer",
    "onSkip",
    "class",
  );
  return (
    <form
      {...rest}
      class={["culmen-question", merged.class]}
      onSubmit={(event) => {
        event.preventDefault();
        merged.onAnswer(new FormData(event.currentTarget).getAll(merged.name).map(String));
      }}
    >
      <fieldset class="culmen-question__group" disabled={merged.disabled}>
        <legend class="culmen-question__prompt">{merged.prompt}</legend>
        <div class="culmen-question__options">
          <For each={merged.options}>
            {(option) => (
              <label class="culmen-question__option">
                <input
                  class="culmen-question__input"
                  type={merged.multiple ? "checkbox" : "radio"}
                  name={merged.name}
                  value={option.value}
                  required={!merged.multiple}
                />
                <span class="culmen-question__label">{option.label}</span>
                <Show when={option.detail}>
                  <span class="culmen-question__detail">{option.detail}</span>
                </Show>
              </label>
            )}
          </For>
        </div>
        <div class="culmen-question__actions">
          <Button class="culmen-question__submit" type="submit" size="sm">
            {merged.submitLabel ?? t("question.submit")}
          </Button>
          <Show when={merged.onSkip}>
            {(onSkip) => (
              <Button
                class="culmen-question__skip"
                variant="ghost"
                size="sm"
                onClick={() => onSkip()()}
              >
                {merged.skipLabel ?? t("question.skip")}
              </Button>
            )}
          </Show>
        </div>
      </fieldset>
    </form>
  );
}
