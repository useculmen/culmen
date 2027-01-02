"use client";

import {
  announce,
  describeFormProblem,
  formChoice,
  formInputName,
  formInputValue,
  formProblems,
  formValues,
  requestFormMessages,
  type FormField,
  type FormFieldType,
  type FormProblem,
} from "@culmen/core";
import { memo, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Button } from "../button/button.tsx";
import { CheckboxGroup } from "../checkbox-group/checkbox-group.tsx";
import { Checkbox } from "../checkbox/checkbox.tsx";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { RadioGroup } from "../radio-group/radio-group.tsx";
import { TextArea } from "../text-area/text-area.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { useKept } from "../use-kept.ts";
import { DayField } from "./day-field.tsx";
import type { RequestFormProps } from "./types.ts";

const mostRadios = 6;

const inputs: Partial<Record<FormFieldType, { type: string; step?: string }>> = {
  email: { type: "email" },
  url: { type: "url" },
  "date-time": { type: "datetime-local" },
  number: { type: "number", step: "any" },
  integer: { type: "number", step: "1" },
};

interface FormControlProps {
  field: FormField;
  name: string;
  problem: FormProblem | undefined;
  disabled: boolean;
}

const FormControl = memo(function FormControl({
  field,
  name,
  problem,
  disabled,
}: FormControlProps) {
  const { t } = useMessages(requestFormMessages);
  const { type, label, description, required = false, options = [], value } = field;
  const defaultValue = formInputValue(field);
  const input = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    if (type === "date-time" && input.current && defaultValue !== undefined)
      input.current.defaultValue = defaultValue;
  }, [type, defaultValue]);
  const shared = {
    label,
    ...(description === undefined ? {} : { description }),
    name,
    required: required && (type !== "choices" || !!field.min),
    invalid: problem !== undefined,
    ...(problem ? { error: describeFormProblem(problem, t) } : {}),
  };
  const started = defaultValue === undefined ? {} : { defaultValue };
  const items = options.map((option, index) => ({
    value: String(index),
    label: option.label,
    ...(option.description === undefined ? {} : { description: option.description }),
  }));

  if (type === "date")
    return <DayField {...shared} defaultValue={defaultValue ?? ""} disabled={disabled} />;
  if (type === "boolean")
    return (
      <Checkbox name={name} description={description} defaultChecked={value === true}>
        {label}
      </Checkbox>
    );
  if (type === "choices")
    return (
      <CheckboxGroup
        {...shared}
        items={items}
        defaultValue={
          typeof value === "object" ? value.flatMap((one) => formChoice(field, one) ?? []) : []
        }
      />
    );
  if (type === "choice") {
    const chosen = formChoice(field, value);
    const choices = required ? items : [...items, { value: "", label: t("requestForm.none") }];
    const isLong =
      items.length > mostRadios && options.every((option) => option.description === undefined);
    return isLong ? (
      <NativeSelect
        {...shared}
        items={choices}
        placeholder={t("requestForm.choose")}
        defaultValue={chosen ?? ""}
      />
    ) : (
      <RadioGroup {...shared} items={choices} defaultValue={chosen ?? (required ? null : "")} />
    );
  }
  if (type === "text" && String(value).includes("\n"))
    return <TextArea {...shared} {...started} rows={4} />;
  return <TextField {...shared} {...(inputs[type] ?? { type: "text" })} {...started} ref={input} />;
});

const controlNamed = (form: HTMLFormElement, name: string) => {
  const input = form.querySelector<HTMLInputElement>(`[name="${name}"]`);
  return input?.type === "hidden"
    ? input.parentElement!.querySelector<HTMLInputElement>("input:not([type='hidden'])")
    : input;
};

const nameOf = (control: Element) =>
  control.getAttribute("name") ??
  control.parentElement?.querySelector("input[type='hidden']")?.getAttribute("name");

const unreadable = (form: HTMLFormElement, fields: readonly FormField[]) =>
  fields.flatMap(({ name, type }, index): [string, FormProblem][] => {
    const input = controlNamed(form, formInputName(index));
    return input?.validity?.badInput || input?.closest(".culmen-date-picker[data-invalid]")
      ? [[name, { message: `requestForm.problem.${type as "number"}` }]]
      : [];
  });

const noProblems: ReadonlyMap<string, FormProblem> = new Map();

const isEnteringDay = () => !!document.activeElement?.closest(".culmen-date-picker");

export function RequestForm({
  disabled = false,
  title,
  fields,
  description,
  submitLabel,
  skipLabel,
  onAnswer,
  onSkip,
  onInput,
  className,
  ...rest
}: RequestFormProps) {
  const { t } = useMessages(requestFormMessages);
  const request = useKept({ title, description, fields });
  const [asked, setAsked] = useState({ request, turn: 0 });
  const [problems, setProblems] = useState(noProblems);
  if (asked.request !== request) {
    setAsked({ request, turn: asked.turn + 1 });
    setProblems(noProblems);
  }
  const settle = (name: string | undefined) => {
    if (name === undefined || !problems.has(name)) return;
    setProblems((all) => new Map([...all].filter(([other]) => other !== name)));
  };
  const submit = (form: HTMLFormElement) => {
    const values = formValues(fields, new FormData(form));
    const found = new Map([...formProblems(fields, values), ...unreadable(form, fields)]);
    flushSync(() => setProblems(found));
    if (found.size === 0) return onAnswer?.(values);
    const first = fields.findIndex(({ name }) => found.has(name));
    const input = controlNamed(form, formInputName(first));
    if (input !== document.activeElement) return input?.focus();
    announce(describeFormProblem(found.get(fields[first]!.name)!, t), {
      priority: "now",
      from: form,
    });
  };
  return (
    <form
      {...rest}
      className={classes("culmen-request-form", className)}
      noValidate
      onInput={(event) => {
        onInput?.(event);
        const input = nameOf(event.target as Element);
        settle(fields.find((_, index) => formInputName(index) === input)?.name);
      }}
      onSubmit={(event) => {
        event.preventDefault();
        submit(event.currentTarget);
      }}
    >
      <fieldset className="culmen-request-form__group" disabled={disabled}>
        <legend className="culmen-request-form__title">{title}</legend>
        {description && <p className="culmen-request-form__description">{description}</p>}
        <div className="culmen-request-form__fields" key={asked.turn}>
          {request.fields.map((field, index) => (
            <FormControl
              key={field.name}
              field={field}
              name={formInputName(index)}
              problem={problems.get(field.name)}
              disabled={disabled}
            />
          ))}
        </div>
        <div
          className="culmen-request-form__actions"
          onMouseDown={(event) => {
            if (isEnteringDay()) event.preventDefault();
          }}
        >
          <Button
            className="culmen-request-form__submit"
            type="submit"
            size="sm"
            onClick={(event) => {
              if (!isEnteringDay()) return;
              const button = event.currentTarget;
              flushSync(() => button.focus());
            }}
          >
            {submitLabel ?? t("requestForm.submit")}
          </Button>
          {onSkip && (
            <Button
              className="culmen-request-form__skip"
              variant="ghost"
              size="sm"
              onClick={() => onSkip()}
            >
              {skipLabel ?? t("requestForm.skip")}
            </Button>
          )}
        </div>
      </fieldset>
    </form>
  );
}
