"use client";

import { answerKey, pickedByKey, questionMessages, takesText } from "@culmen/core";
import { submitOnModEnter } from "@culmen/core/controls";
import { memo, useRef, useState, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { Kbd } from "../kbd/kbd.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { QuestionProps } from "./types.ts";

interface OptionProps {
  ref?: Ref<HTMLInputElement>;
  index: number;
  name: string;
  value: string;
  multiple: boolean;
  isOther?: boolean;
  label: ReactNode;
  description?: string | undefined;
}

const Option = memo(function Option({
  ref,
  index,
  name,
  value,
  multiple,
  isOther = false,
  label,
  description,
}: OptionProps) {
  const key = answerKey(index);
  return (
    <label className="culmen-question__option" data-other={isOther ? "" : undefined}>
      <input
        ref={ref}
        className="culmen-question__input"
        type={multiple ? "checkbox" : "radio"}
        name={name}
        value={value}
        required={!multiple}
        aria-invalid="false"
        aria-keyshortcuts={key}
      />
      <span className="culmen-question__label">{label}</span>
      {description && <span className="culmen-question__description">{description}</span>}
      {key && (
        <Kbd className="culmen-question__key" aria-hidden="true">
          {key}
        </Kbd>
      )}
    </label>
  );
});

export function Question({
  disabled = false,
  question,
  options,
  multiple = false,
  allowOther = false,
  allowNote = false,
  name = "answer",
  submitLabel,
  skipLabel,
  otherLabel,
  otherAnswerLabel,
  noteLabel,
  onAnswer,
  onSkip,
  onKeyDown,
  onChange,
  className,
  ...rest
}: QuestionProps) {
  const { t } = useMessages(questionMessages);
  const [otherChosen, setOtherChosen] = useState(false);
  const other = useRef<HTMLInputElement>(null);
  const otherText = useRef<HTMLInputElement>(null);
  const note = useRef<HTMLTextAreaElement>(null);
  const pick = (event: KeyboardEvent<HTMLFormElement>) => {
    onKeyDown?.(event);
    const index = pickedByKey(event.nativeEvent);
    if (index === undefined || takesText(event.target as Element)) return;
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
      className={classes("culmen-question", className)}
      onKeyDown={pick}
      onChange={(event) => {
        onChange?.(event);
        setOtherChosen(other.current?.checked ?? false);
      }}
      onSubmit={(event) => {
        event.preventDefault();
        const typed = other.current?.checked ? otherText.current!.value.trim() : "";
        const noted = note.current?.value.trim();
        onAnswer?.({
          values: new FormData(event.currentTarget)
            .getAll(name)
            .map(String)
            .filter((value) => value !== ""),
          ...(typed && { other: typed }),
          ...(noted && { note: noted }),
        });
      }}
    >
      <fieldset className="culmen-question__group" disabled={disabled}>
        <legend className="culmen-question__question">{question}</legend>
        <div className="culmen-question__options">
          {options.map(({ value, label, description }, index) => (
            <Option
              key={value}
              index={index}
              name={name}
              value={value}
              multiple={multiple}
              label={label}
              description={description}
            />
          ))}
          {allowOther && (
            <>
              <Option
                ref={other}
                index={options.length}
                name={name}
                value=""
                multiple={multiple}
                isOther
                label={otherLabel ?? t("question.other")}
              />
              <input
                ref={otherText}
                className="culmen-text-field culmen-question__other"
                type="text"
                name={`${name}-other`}
                pattern=".*\S.*"
                aria-label={otherAnswerLabel ?? t("question.otherAnswer")}
                required={otherChosen}
              />
            </>
          )}
        </div>
        {allowNote && (
          <label className="culmen-question__note">
            <span className="culmen-question__note-label">{noteLabel ?? t("question.note")}</span>
            <textarea
              ref={note}
              className="culmen-text-area culmen-question__note-input"
              name={`${name}-note`}
              rows={2}
              onKeyDown={(event) => submitOnModEnter(event.nativeEvent, event.currentTarget)}
            />
          </label>
        )}
        <div className="culmen-question__actions">
          <Button className="culmen-question__submit" type="submit" size="sm">
            {submitLabel ?? t("question.submit")}
          </Button>
          {onSkip && (
            <Button
              className="culmen-question__skip"
              variant="ghost"
              size="sm"
              onClick={() => onSkip()}
            >
              {skipLabel ?? t("question.skip")}
            </Button>
          )}
        </div>
      </fieldset>
    </form>
  );
}
