import { createSignal, For, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  answerKey,
  pickedByKey,
  questionMessages,
  takesText,
  type QuestionAnswer,
  type QuestionOption,
  type SpecProps,
} from "@culmen/core";
import { submitOnModEnter } from "@culmen/core/controls";
import type spec from "@culmen/core/specs/question";
import { Button } from "../button/button.tsx";
import { callHandler } from "../change.ts";
import { Kbd } from "../kbd/kbd.tsx";
import { useMessages } from "../locale/locale.tsx";

type QuestionSpecProps = SpecProps<typeof spec>;

export interface QuestionProps
  extends
    QuestionSpecProps,
    Omit<
      JSX.FormHTMLAttributes<HTMLFormElement>,
      keyof QuestionSpecProps | "children" | "onSubmit"
    > {
  question: string;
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
  onAnswer?: (answer: QuestionAnswer) => void;
  onSkip?: () => void;
}

const Hint = (props: { index: number }) => (
  <Show when={answerKey(props.index)}>
    {(key) => (
      <Kbd class="culmen-question__key" aria-hidden="true">
        {key()}
      </Kbd>
    )}
  </Show>
);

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
    "question",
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
    "onKeyDown",
    "class",
  );
  const pick = (event: KeyboardEvent & { currentTarget: HTMLFormElement; target: Element }) => {
    callHandler(merged.onKeyDown, event);
    const index = pickedByKey(event);
    if (index === undefined || takesText(event.target)) return;
    const input =
      event.currentTarget.querySelectorAll<HTMLInputElement>(".culmen-question__input")[index];
    if (!input || input.matches(":disabled")) return;
    event.preventDefault();
    input.focus();
    input.click();
  };
  return (
    <form
      {...rest}
      class={["culmen-question", merged.class]}
      onKeyDown={pick}
      onChange={() => setOtherChosen(other?.checked ?? false)}
      onSubmit={(event) => {
        event.preventDefault();
        const typed = other?.checked ? otherText!.value.trim() : "";
        const noted = note?.value.trim();
        merged.onAnswer?.({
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
        <legend class="culmen-question__question">{merged.question}</legend>
        <div class="culmen-question__options">
          <For each={merged.options} keyed={({ value }) => value}>
            {(option, index) => (
              <label class="culmen-question__option">
                <input
                  class="culmen-question__input"
                  type={merged.multiple ? "checkbox" : "radio"}
                  name={merged.name}
                  value={option().value}
                  required={!merged.multiple}
                  aria-invalid="false"
                  aria-keyshortcuts={answerKey(index())}
                />
                <span class="culmen-question__label">{option().label}</span>
                <Show when={option().description}>
                  <span class="culmen-question__description">{option().description}</span>
                </Show>
                <Hint index={index()} />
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
                aria-invalid="false"
                aria-keyshortcuts={answerKey(merged.options.length)}
              />
              <span class="culmen-question__label">{merged.otherLabel ?? t("question.other")}</span>
              <Hint index={merged.options.length} />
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
              onKeyDown={(event) => submitOnModEnter(event, event.currentTarget)}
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
