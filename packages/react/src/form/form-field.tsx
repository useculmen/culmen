"use client";

import type { ChangeDetails } from "@culmen/core";
import {
  hasFocusIn,
  holdWhileComposing,
  isPickingIn,
  refusalIn,
  showText,
  typedText,
} from "@culmen/core/controls";
import { optionsOf, type Field, type FieldState, type ListField } from "@culmen/core/engines/form";
import { namesOf } from "@culmen/core/engines/together";
import {
  memo,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import { flushSync } from "react-dom";
import { Button } from "../button/button.tsx";
import { CheckboxGroup } from "../checkbox-group/checkbox-group.tsx";
import { Checkbox } from "../checkbox/checkbox.tsx";
import { classes } from "../classes.ts";
import { FieldList } from "../field-list/field-list.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { RadioGroup } from "../radio-group/radio-group.tsx";
import { Switch } from "../switch/switch.tsx";
import { TextArea } from "../text-area/text-area.tsx";
import { TextField } from "../text-field/text-field.tsx";
import {
  controlOf,
  partId,
  useControls,
  useFieldState,
  useForm,
  useThere,
  type DrawControl,
} from "./context.ts";

type FieldOfType<Type extends Field["type"]> = Extract<Field, { type: Type }>;

interface OwnFieldProps {
  own: FieldState;
}

interface BuiltInProps extends OwnFieldProps {
  isFocused: RefObject<boolean>;
}

type TextControlElement = HTMLInputElement | HTMLTextAreaElement;

const mostRadios = 6;

const inputs: Partial<Record<string, { type: string; step?: string }>> = {
  email: { type: "email" },
  url: { type: "url" },
  password: { type: "password" },
  date: { type: "date" },
  "date-time": { type: "datetime-local" },
  number: { type: "number", step: "any" },
  integer: { type: "number", step: "1" },
};

const itemsOf = (field: Field) =>
  optionsOf(field).map(({ value, label, description }) => ({
    value,
    label,
    ...(description === undefined ? {} : { description }),
  }));

const peopleId = (id: string, inputName: string) => `${partId(id, inputName)}-people`;

function useShared({ key, field, error, inputName }: FieldState) {
  const { id, isDisabled } = useForm();
  const others = useThere(key);
  return {
    label: field.label,
    description: field.description,
    error,
    invalid: error !== undefined,
    required: field.required === true,
    disabled: isDisabled,
    ...(others && { "aria-describedby": peopleId(id, inputName) }),
  };
}

function useChange(key: string) {
  const { session } = useForm();
  return (value: unknown, details?: ChangeDetails) => {
    if (!session.change(key, value)) details?.cancel();
  };
}

const onceDrawn = (root: RefObject<HTMLElement | null>, run: (part: HTMLElement) => void) =>
  queueMicrotask(() => {
    flushSync(() => {});
    if (root.current) run(root.current);
  });

const limitsOf = (field: Field) => {
  const { type, min, max } = field as Extract<Field, { min?: number }>;
  return type === "number" || type === "integer" ? { min, max } : { minLength: min };
};

function TextControl({ own, isFocused }: BuiltInProps) {
  const { session } = useForm();
  const shared = useShared(own);
  const { key, field, inputName, text, isUnreadable } = own;
  const [first] = useState(text);
  const [isLong] = useState(
    field.type === "text" && (field.multiline === true || text.includes("\n")),
  );
  const { autocomplete, placeholder } = field as FieldOfType<"text">;
  const input = useRef<TextControlElement>(null);
  const isTime = field.type === "date-time";
  useLayoutEffect(() => {
    if (isTime) input.current!.defaultValue = first;
  }, [isTime, first]);
  useLayoutEffect(() => holdWhileComposing(input.current!), []);
  const seen = useRef(own);
  useLayoutEffect(() => {
    if (seen.current === own) return;
    seen.current = own;
    if (!isUnreadable) showText(input.current!, text);
  }, [own, text, isUnreadable]);
  const given = {
    ...shared,
    ...limitsOf(field),
    autoComplete: autocomplete,
    placeholder,
    name: inputName,
    ...(first === "" ? {} : { defaultValue: first }),
    ref: (element: TextControlElement | null) => {
      input.current = element;
    },
    onValueChange: (_: string, details: ChangeDetails) => {
      if (!session.type(key, typedText(input.current!), input.current!.validity.badInput))
        details.cancel();
      else if (!isFocused.current) session.blur(key);
    },
  };
  return isLong ? (
    <TextArea {...given} grow rows={4} />
  ) : (
    <TextField {...given} {...(inputs[field.type] ?? { type: "text" })} />
  );
}

function ChoiceControl({ own }: OwnFieldProps) {
  const { t } = useForm();
  const shared = useShared(own);
  const change = useChange(own.key);
  const field = own.field as FieldOfType<"choice">;
  const { autocomplete, control, required, placeholder } = field;
  const options = itemsOf(field);
  const items = required ? options : [...options, { value: "", label: t("requestForm.none") }];
  const isSelect = control
    ? control === "select"
    : options.length > mostRadios && !options.some(({ description }) => description !== undefined);
  const value = own.value as string | null;
  return isSelect ? (
    <NativeSelect
      {...shared}
      name={own.inputName}
      items={items}
      autoComplete={autocomplete}
      placeholder={placeholder ?? t("requestForm.choose")}
      value={value ?? ""}
      onValueChange={change}
    />
  ) : (
    <RadioGroup
      {...shared}
      name={own.inputName}
      items={items}
      value={value ?? (required ? null : "")}
      onValueChange={change}
    />
  );
}

function Choices({ own }: OwnFieldProps) {
  const shared = useShared(own);
  const change = useChange(own.key);
  return (
    <CheckboxGroup
      {...shared}
      name={own.inputName}
      items={itemsOf(own.field)}
      value={own.value as string[]}
      onValueChange={change}
    />
  );
}

interface HelpProps {
  id: string;
  part: "description" | "error";
  text: string | undefined;
}

function Help({ id, part, text }: HelpProps) {
  if (text === undefined) return null;
  return (
    <p
      className={part === "error" ? "culmen-form__error" : "culmen-form__help"}
      id={`${id}-${part}`}
    >
      {text}
    </p>
  );
}

const describedBy = (
  id: string,
  { description, error, "aria-describedby": people }: ReturnType<typeof useShared>,
) =>
  classes(
    description === undefined ? undefined : `${id}-description`,
    error === undefined ? undefined : `${id}-error`,
    people,
  ) || undefined;

function BooleanControl({ own }: OwnFieldProps) {
  const help = useShared(own);
  const { label, description, error, invalid, disabled } = help;
  const change = useChange(own.key);
  const id = useId();
  const shared = {
    name: own.inputName,
    invalid,
    disabled,
    checked: own.value === true,
    onCheckedChange: change,
  };
  if ((own.field as FieldOfType<"boolean">).control !== "switch")
    return (
      <Checkbox
        {...shared}
        aria-describedby={help["aria-describedby"]}
        description={description}
        error={error}
      >
        {label}
      </Checkbox>
    );
  return (
    <>
      <Switch {...shared} aria-describedby={describedBy(id, help)}>
        {label}
      </Switch>
      <Help id={id} part="description" text={description} />
      <Help id={id} part="error" text={error} />
    </>
  );
}

const noDays = ["", ""] as const;

function RangeControl({ own, isFocused }: BuiltInProps) {
  const { session, t } = useForm();
  const id = useId();
  const help = useShared(own);
  const { label, description, error, invalid, required, disabled } = help;
  const [start, end] = (own.value as readonly [string, string] | null) ?? noDays;
  const [first] = useState([start, end]);
  const group = useRef<HTMLDivElement>(null);
  const inputsNow = () => [...group.current!.querySelectorAll("input")];
  const seen = useRef(own);
  useLayoutEffect(() => {
    if (seen.current === own) return;
    seen.current = own;
    if (own.isUnreadable) return;
    for (const [index, input] of inputsNow().entries()) showText(input, [start, end][index] ?? "");
  });
  const day = (index: 0 | 1) => (
    <TextField
      type="date"
      label={t(index === 0 ? "form.firstDay" : "form.lastDay")}
      name={index === 0 ? own.inputName : own.endName!}
      {...(first[index] ? { defaultValue: first[index] } : {})}
      required={required}
      disabled={disabled}
      invalid={invalid}
      onValueChange={(_, details) => {
        const days = inputsNow();
        const texts = days.map(({ value }) => value);
        const isHalf = days.some(({ validity }) => validity.badInput);
        if (!session.type(own.key, texts, isHalf)) details.cancel();
        else if (!isFocused.current) session.blur(own.key);
      }}
    />
  );
  return (
    <fieldset
      className="culmen-form__range"
      aria-describedby={describedBy(id, help)}
      disabled={disabled}
    >
      <legend className="culmen-form__label">{label}</legend>
      <Help id={id} part="description" text={description} />
      <div ref={group} className="culmen-form__days">
        {day(0)}
        {day(1)}
      </div>
      <Help id={id} part="error" text={error} />
    </fieldset>
  );
}

function ListControl({ own }: OwnFieldProps) {
  const { session, t, rowLabel } = useForm();
  const controls = useControls();
  const { label, description, error, disabled, "aria-describedby": people } = useShared(own);
  const field = own.field as ListField;
  const { name, fields } = field;
  return (
    <FieldList
      label={label}
      description={description}
      error={error}
      disabled={disabled}
      aria-describedby={people}
      rows={(own.rows ?? []).map(({ id }) => id)}
      rowLabel={(index) => rowLabel(field, index)}
      addLabel={field.addLabel ?? t("form.addRow")}
      min={Math.max(field.min ?? 0, field.required ? 1 : 0)}
      max={field.max ?? Infinity}
      onAdd={() => session.addRow(name)}
      onRemove={(id) => session.removeRow(name, id)}
      onMove={(id, to) => session.moveRow(name, id, to)}
    >
      {(row) => (
        <>
          {fields.map((one) => (
            <FormField
              key={one.name}
              name={`${name}/${row}/${one.name}`}
              control={`${name}.${one.name}`}
              draw={controlOf(controls, `${name}.${one.name}`)}
            />
          ))}
        </>
      )}
    </FieldList>
  );
}

const builtIn: Partial<Record<string, (props: BuiltInProps) => ReactNode>> = {
  choice: ChoiceControl,
  choices: Choices,
  boolean: BooleanControl,
  "date-range": RangeControl,
  list: ListControl,
};

const extrasOf = (field: Field) => {
  const { type, min, max, placeholder } = field as FieldOfType<"text"> & { max?: number };
  return {
    ...("options" in field && { items: itemsOf(field) }),
    ...((type as string) !== "choices" &&
      (type as string) !== "list" && {
        ...(min !== undefined && { min }),
        ...(max !== undefined && { max }),
      }),
    ...(placeholder !== undefined && { placeholder }),
  };
};

interface AppControlProps extends OwnFieldProps {
  draw: DrawControl;
  root: RefObject<HTMLDivElement | null>;
}

function AppControl({ own, draw, root }: AppControlProps) {
  const shared = useShared(own);
  const { session } = useForm();
  const { key, field, inputName, endName, value } = own;
  const change = (next: unknown, details?: ChangeDetails) => {
    const isOutside = root.current !== null && !hasFocusIn(root.current);
    if (!session.enter(key, next)) return details?.cancel();
    onceDrawn(root, (part) => {
      session.refuse(new Map([[key, refusalIn(part)]]));
      session.settle(key, isOutside);
    });
  };
  const [wasList, setWasList] = useState(Array.isArray(value));
  if (Array.isArray(value) && !wasList) setWasList(true);
  return draw({
    ...shared,
    ...extrasOf(field),
    ...(field.type === "date-range" ? { startName: inputName, endName } : { name: inputName }),
    value: value === undefined && wasList ? [] : value,
    onValueChange: change,
  } as never);
}

interface FormFieldProps {
  name: string;
  control?: string;
  draw: DrawControl | undefined;
}

const FormField = memo(function FormField({ name, control = name, draw }: FormFieldProps) {
  const { id, session, t, resets, isDisabled, savesOnChange, focusField } = useForm();
  const root = useRef<HTMLDivElement>(null);
  const isFocused = useRef(false);
  useLayoutEffect(() => {
    isFocused.current = hasFocusIn(root.current!);
  }, []);
  const own = useFieldState(session, name);
  const others = useThere(name);
  const noteId = useId();
  if (!draw && own.field.type === "custom")
    throw new Error(`Give the control of the custom field "${control}" in controls.`);
  const BuiltIn = builtIn[own.field.type as string] ?? TextControl;
  const decide = (choose: (name: string) => void) => {
    flushSync(() => choose(name));
    focusField(own.inputName);
  };
  return (
    <div
      ref={root}
      className="culmen-form__field"
      id={partId(id, own.inputName)}
      onFocus={({ currentTarget, target }) => {
        if (currentTarget.contains(target)) isFocused.current = true;
      }}
      onBlur={({ currentTarget, target, relatedTarget }) => {
        if (!currentTarget.contains(target) || currentTarget.contains(relatedTarget)) return;
        isFocused.current = false;
        onceDrawn(root, (part) => {
          const refusal = own.rows ? undefined : refusalIn(part);
          if (!own.rows) session.refuse(new Map([[name, refusal]]));
          if (!refusal || !isPickingIn(part)) session.blur(name);
        });
      }}
    >
      {draw ? (
        <AppControl key={resets} own={own} draw={draw} root={root} />
      ) : (
        <BuiltIn own={own} isFocused={isFocused} />
      )}
      {own.theirs !== undefined && (
        <div className="culmen-form__theirs">
          <span id={noteId}>{t("form.theirs", { value: own.theirs })}</span>
          <Button
            variant="outline"
            size="sm"
            aria-describedby={noteId}
            disabled={isDisabled}
            onClick={() => decide(session.takeTheirs)}
          >
            {t("form.useTheirs")}
          </Button>
          {savesOnChange && (
            <Button
              variant="outline"
              size="sm"
              aria-describedby={noteId}
              disabled={isDisabled}
              onClick={() => decide(session.keepMine)}
            >
              {t("form.keepMine")}
            </Button>
          )}
        </div>
      )}
      {others && (
        <div
          className="culmen-form__people"
          id={peopleId(id, own.inputName)}
          role="group"
          aria-label={t("form.here", { names: namesOf(others) })}
        >
          {others.map((person) => (
            <span
              key={person.key}
              className="culmen-form__person"
              dir="auto"
              style={{ "--culmen-form-person": person.hue } as CSSProperties}
            >
              {person.name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
});

interface FormFieldsProps {
  names: readonly string[];
}

export function FormFields({ names }: FormFieldsProps) {
  const controls = useControls();
  return (
    <>
      {names.map((name) => (
        <FormField key={name} name={name} draw={controlOf(controls, name)} />
      ))}
    </>
  );
}
