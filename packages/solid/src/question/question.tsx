import { createSignal, For, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  questionMessages,
  type QuestionAnswer,
  type QuestionOption,
  type SpecProps,
} from "@culmen/core";
import type spec from "@culmen/core/specs/question";
import { Button } from "../button/button.tsx";
import { useMessages } from "../locale/locale.tsx";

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
  allowOther?: boolean;
  allowNote?: boolean;
  name?: string;
  submitLabel?: string;
  skipLabel?: string;
  otherLabel?: string;
  otherAnswerLabel?: string;
  noteLabel?: string;
  onAnswer: (answer: QuestionAnswer) => void;
  onSkip?: () => void;
}

export function Question(props: QuestionProps) {
  const { t } = useMessages(questionMessages);
  const merged = merge(
    {
      disabled: false,
      multiple: false,
      allowOther: false,
      allowNote: false,
      name: "answer",
    } as const,
    props,
  );
  const [otherChosen, setOtherChosen] = createSignal(false);
  let other: HTMLInputElement | undefined;
  let otherText: HTMLInputElement | undefined;
  let note: HTMLTextAreaElement | undefined;
  const rest = omit(
    merged,
    "disabled",
    "prompt",
    "options",
    "multiple",
    "allowOther",
    "allowNote",
    "name",
    "submitLabel",
    "skipLabel",
    "otherLabel",
    "otherAnswerLabel",
    "noteLabel",
    "onAnswer",
    "onSkip",
    "class",
  );
  return (
    <form
      {...rest}
      class={["culmen-question", merged.class]}
      onChange={() => setOtherChosen(other?.checked ?? false)}
      onSubmit={(event) => {
        event.preventDefault();
        const typed = other?.checked ? otherText!.value.trim() : "";
        const noted = note?.value.trim();
        merged.onAnswer({
          values: new FormData(event.currentTarget)
            .getAll(merged.name)
            .map(String)
            .filter((value) => value !== ""),
          ...(typed && { other: typed }),
          ...(noted && { note: noted }),
        });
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
          <Show when={merged.allowOther}>
            <label class="culmen-question__option" data-other="">
              <input
                ref={other}
                class="culmen-question__input"
                type={merged.multiple ? "checkbox" : "radio"}
                name={merged.name}
                value=""
                required={!merged.multiple}
              />
              <span class="culmen-question__label">{merged.otherLabel ?? t("question.other")}</span>
            </label>
            <input
              ref={otherText}
              class="culmen-text-field culmen-question__other"
              type="text"
              name={`${merged.name}-other`}
              pattern=".*\S.*"
              aria-label={merged.otherAnswerLabel ?? t("question.otherAnswer")}
              required={otherChosen()}
            />
          </Show>
        </div>
        <Show when={merged.allowNote}>
          <label class="culmen-question__note">
            <span class="culmen-question__note-label">
              {merged.noteLabel ?? t("question.note")}
            </span>
            <textarea
              ref={note}
              class="culmen-text-area culmen-question__note-input"
              name={`${merged.name}-note`}
              rows="2"
            />
          </label>
        </Show>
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
