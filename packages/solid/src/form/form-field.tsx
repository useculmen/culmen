import {
  createEffect,
  createMemo,
  createUniqueId,
  flush,
  For,
  Match,
  onSettled,
  Show,
  Switch as Choose,
  untrack,
} from "solid-js";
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
import { namesOf, peopleAt } from "@culmen/core/engines/together";
import { Button } from "../button/button.tsx";
import { CheckboxGroup } from "../checkbox-group/checkbox-group.tsx";
import { Checkbox } from "../checkbox/checkbox.tsx";
import { FieldList } from "../field-list/field-list.tsx";
import { createHelp } from "../help.ts";
import { NativeSelect } from "../native-select/native-select.tsx";
import { RadioGroup } from "../radio-group/radio-group.tsx";
import { Switch } from "../switch/switch.tsx";
import { TextArea } from "../text-area/text-area.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { controlOf, partId, useForm, type DrawControl } from "./context.ts";

type FieldOfType<Type extends Field["type"]> = Extract<Field, { type: Type }>;

interface OwnFieldProps {
  own: FieldState;
}

interface TypedFieldProps extends OwnFieldProps {
  isFocused: () => boolean;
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

const peopleId = (id: string, { inputName }: FieldState) => `${partId(id, inputName)}-people`;

function useShared(props: OwnFieldProps) {
  const form = useForm();
  return () => ({
    label: props.own.field.label,
    description: props.own.field.description,
    error: props.own.error,
    invalid: props.own.error !== undefined,
    required: props.own.field.required === true,
    disabled: form.isDisabled(),
    ...(peopleAt(form.there(), props.own.key) && {
      "aria-describedby": peopleId(form.id, props.own),
    }),
  });
}

function useChange(props: OwnFieldProps) {
  const { session } = useForm();
  return (value: unknown, details?: ChangeDetails) => {
    if (!session.change(props.own.key, value)) details?.cancel();
  };
}

const onceDrawn = (root: () => HTMLElement, run: (part: HTMLElement) => void) =>
  queueMicrotask(() => {
    const part = root();
    if (!part.isConnected) return;
    flush();
    run(part);
  });

function TextControl(props: TypedFieldProps & { root: () => HTMLElement }) {
  const { session } = useForm();
  const shared = useShared(props);
  const defaultValue = untrack(() => props.own.text);
  const isTime = untrack(() => props.own.field.type === "date-time");
  const isLong = untrack(() => {
    const { field } = props.own;
    return field.type === "text" && (field.multiline === true || defaultValue.includes("\n"));
  });
  const limits = () => {
    const { type, min, max } = props.own.field as Extract<Field, { min?: number }>;
    if (type === "number" || type === "integer") return { min, max };
    return { minlength: min };
  };
  const hints = () => {
    const { autocomplete, placeholder } = props.own.field as FieldOfType<"text">;
    return { autocomplete, placeholder };
  };
  const input = () => props.root().querySelector<TextControlElement>("input, textarea")!;
  onSettled(() => {
    if (isTime) input().defaultValue = defaultValue;
    return holdWhileComposing(input());
  });
  createEffect(
    () => ({ text: props.own.text, isUnreadable: props.own.isUnreadable }),
    ({ text, isUnreadable }) => {
      if (!isUnreadable) showText(input(), text);
    },
    { defer: true },
  );
  const given = () => ({
    ...shared(),
    ...limits(),
    ...hints(),
    name: props.own.inputName,
    ...(defaultValue === "" ? {} : { defaultValue }),
    onValueChange: (_: string, details: ChangeDetails) => {
      if (!session.type(props.own.key, typedText(input()), input().validity.badInput))
        details.cancel();
      else if (!props.isFocused()) session.blur(props.own.key);
    },
  });
  return (
    <Show
      when={isLong}
      fallback={<TextField {...given()} {...(inputs[props.own.field.type] ?? { type: "text" })} />}
    >
      <TextArea {...given()} grow rows={4} />
    </Show>
  );
}

function ChoiceControl(props: OwnFieldProps) {
  const { t } = useForm();
  const shared = useShared(props);
  const change = useChange(props);
  const field = () => props.own.field as FieldOfType<"choice">;
  const items = () =>
    field().required
      ? itemsOf(field())
      : [...itemsOf(field()), { value: "", label: t("requestForm.none") }];
  const isSelect = () => {
    const { control } = field();
    if (control) return control === "select";
    const options = optionsOf(field());
    return (
      options.length > mostRadios && !options.some(({ description }) => description !== undefined)
    );
  };
  const value = () => props.own.value as string | null;
  return (
    <Show
      when={isSelect()}
      fallback={
        <RadioGroup
          {...shared()}
          name={props.own.inputName}
          items={items()}
          value={value() ?? (field().required ? null : "")}
          onValueChange={change}
        />
      }
    >
      <NativeSelect
        {...shared()}
        name={props.own.inputName}
        items={items()}
        autocomplete={field().autocomplete}
        placeholder={field().placeholder ?? t("requestForm.choose")}
        value={value() ?? ""}
        onValueChange={change}
      />
    </Show>
  );
}

function BooleanControl(props: OwnFieldProps) {
  const shared = useShared(props);
  const change = useChange(props);
  const id = createUniqueId();
  const help = createHelp(id, {
    get description() {
      return props.own.field.description;
    },
    get error() {
      return props.own.error;
    },
    get "aria-describedby"() {
      return shared()["aria-describedby"];
    },
  });
  const isSwitch = () => (props.own.field as FieldOfType<"boolean">).control === "switch";
  return (
    <Show
      when={isSwitch()}
      fallback={
        <Checkbox
          name={props.own.inputName}
          description={props.own.field.description}
          error={props.own.error}
          invalid={shared().invalid}
          disabled={shared().disabled}
          aria-describedby={shared()["aria-describedby"]}
          checked={props.own.value === true}
          onCheckedChange={change}
        >
          {props.own.field.label}
        </Checkbox>
      }
    >
      <Switch
        name={props.own.inputName}
        invalid={shared().invalid}
        disabled={shared().disabled}
        aria-describedby={help.describedBy()}
        checked={props.own.value === true}
        onCheckedChange={change}
      >
        {props.own.field.label}
      </Switch>
      <Show when={help.description() !== undefined}>
        <p class="culmen-form__help" id={`${id}-description`}>
          {help.description()}
        </p>
      </Show>
      <Show when={help.error() !== undefined}>
        <p class="culmen-form__error" id={`${id}-error`}>
          {help.error()}
        </p>
      </Show>
    </Show>
  );
}

function RangeControl(props: TypedFieldProps) {
  const { session, t } = useForm();
  const id = createUniqueId();
  const shared = useShared(props);
  const days = (): readonly string[] => (props.own.value as readonly string[] | null) ?? ["", ""];
  const help = createHelp(id, {
    get description() {
      return props.own.field.description;
    },
    get error() {
      return props.own.error;
    },
    get "aria-describedby"() {
      return shared()["aria-describedby"];
    },
  });
  const started = untrack(days);
  const fields: HTMLInputElement[] = [];
  createEffect(
    () => ({ shown: days(), isUnreadable: props.own.isUnreadable }),
    ({ shown, isUnreadable }) => {
      if (isUnreadable) return;
      for (const [index, input] of fields.entries()) showText(input, shown[index] ?? "");
    },
    { defer: true },
  );
  const change = (_: string, details: ChangeDetails) => {
    const typed = fields.map(({ value }) => value);
    const isHalf = fields.some(({ validity }) => validity.badInput);
    if (!session.type(props.own.key, typed, isHalf)) details.cancel();
    else if (!props.isFocused()) session.blur(props.own.key);
  };
  const day = (index: 0 | 1) => (
    <TextField
      type="date"
      label={t(index === 0 ? "form.firstDay" : "form.lastDay")}
      name={index === 0 ? props.own.inputName : props.own.endName!}
      {...(started[index] ? { defaultValue: started[index] } : {})}
      required={shared().required}
      disabled={shared().disabled}
      invalid={shared().invalid}
      ref={(element) => {
        fields[index] = element;
      }}
      onValueChange={change}
    />
  );
  return (
    <fieldset
      class="culmen-form__range"
      aria-describedby={help.describedBy()}
      disabled={shared().disabled}
    >
      <legend class="culmen-form__label">{shared().label}</legend>
      <Show when={help.description() !== undefined}>
        <p class="culmen-form__help" id={`${id}-description`}>
          {help.description()}
        </p>
      </Show>
      <div class="culmen-form__days">
        {day(0)}
        {day(1)}
      </div>
      <Show when={help.error() !== undefined}>
        <p class="culmen-form__error" id={`${id}-error`}>
          {help.error()}
        </p>
      </Show>
    </fieldset>
  );
}

function ListControl(props: OwnFieldProps) {
  const { session, t, rowLabel } = useForm();
  const shared = useShared(props);
  const field = () => props.own.field as ListField;
  const name = () => field().name;
  return (
    <FieldList
      label={field().label}
      description={field().description}
      error={props.own.error}
      disabled={shared().disabled}
      aria-describedby={shared()["aria-describedby"]}
      rows={(props.own.rows ?? []).map(({ id }) => id)}
      rowLabel={(index) => rowLabel(field(), index)}
      addLabel={field().addLabel ?? t("form.addRow")}
      min={Math.max(field().min ?? 0, field().required ? 1 : 0)}
      max={field().max ?? Infinity}
      onAdd={() => session.addRow(name())}
      onRemove={(id) => session.removeRow(name(), id)}
      onMove={(id, to) => session.moveRow(name(), id, to)}
    >
      {(row) => (
        <For each={field().fields} keyed={(one) => one.name}>
          {(one) => (
            <FormField
              name={`${untrack(name)}/${row}/${untrack(one).name}`}
              control={`${untrack(name)}.${untrack(one).name}`}
            />
          )}
        </For>
      )}
    </FieldList>
  );
}

function BuiltInControl(props: TypedFieldProps & { root: () => HTMLElement }) {
  const type = () => props.own.field.type;
  return (
    <Choose
      fallback={<TextControl own={props.own} root={props.root} isFocused={props.isFocused} />}
    >
      <Match when={type() === "choice"}>
        <ChoiceControl own={props.own} />
      </Match>
      <Match when={type() === "choices"}>
        <Choices own={props.own} />
      </Match>
      <Match when={type() === "boolean"}>
        <BooleanControl own={props.own} />
      </Match>
      <Match when={type() === "date-range"}>
        <RangeControl own={props.own} isFocused={props.isFocused} />
      </Match>
      <Match when={type() === "list"}>
        <ListControl own={props.own} />
      </Match>
    </Choose>
  );
}

function Choices(props: OwnFieldProps) {
  const shared = useShared(props);
  const change = useChange(props);
  return (
    <CheckboxGroup
      {...shared()}
      name={props.own.inputName}
      items={itemsOf(props.own.field)}
      value={props.own.value as readonly string[]}
      onValueChange={change}
    />
  );
}

function AppControl(props: OwnFieldProps & { draw: DrawControl; root: () => HTMLElement }) {
  const shared = useShared(props);
  const { session } = useForm();
  const change = (next: unknown, details?: ChangeDetails) => {
    const { key } = props.own;
    const root = props.root() as HTMLElement | undefined;
    const isOutside = root !== undefined && !hasFocusIn(root);
    if (!session.enter(key, next)) return details?.cancel();
    onceDrawn(props.root, (part) => {
      session.refuse(new Map([[key, refusalIn(part)]]));
      session.settle(key, isOutside);
    });
  };
  const value = createMemo<unknown>((last) =>
    props.own.value === undefined && Array.isArray(last) ? [] : props.own.value,
  );
  const first = untrack(() => props.own.field);
  const extra = (["min", "max", "placeholder"] as const).filter(
    (name) => name in first && first.type !== "choices" && first.type !== "list",
  );
  const control = {
    get label() {
      return shared().label;
    },
    get description() {
      return shared().description;
    },
    get error() {
      return shared().error;
    },
    get invalid() {
      return shared().invalid;
    },
    get required() {
      return shared().required;
    },
    get disabled() {
      return shared().disabled;
    },
    get value() {
      return value();
    },
    onValueChange: change,
  };
  const named =
    first.type === "date-range"
      ? {
          get startName() {
            return props.own.inputName;
          },
          get endName() {
            return props.own.endName;
          },
        }
      : {
          get name() {
            return props.own.inputName;
          },
        };
  const parts: object[] = [named];
  if ("options" in first)
    parts.push({
      get items() {
        return itemsOf(props.own.field);
      },
    });
  for (const name of extra)
    parts.push({
      get [name]() {
        return (props.own.field as unknown as Record<string, unknown>)[name];
      },
    });
  for (const part of parts)
    Object.defineProperties(control, Object.getOwnPropertyDescriptors(part));
  return untrack(() => props.draw(control as never));
}

export function FormField(props: { name: string; control?: string }) {
  const form = useForm();
  const { id, session, state, t } = form;
  const own = createMemo<FieldState>((last) => {
    state();
    return session.field(props.name) ?? last!;
  });
  const draw = untrack(() => {
    const name = props.control ?? props.name;
    const given = controlOf(form, name);
    if (!given && own().field.type === "custom")
      throw new Error(`Give the control of the custom field "${name}" in controls.`);
    return given;
  });
  const noteId = createUniqueId();
  const decide = (choose: (name: string) => void) => {
    choose(props.name);
    flush();
    form.focusField(own().inputName);
  };
  let root!: HTMLDivElement;
  let isFocused = false;
  onSettled(() => {
    isFocused = hasFocusIn(root);
  });
  return (
    <div
      ref={root}
      class="culmen-form__field"
      id={partId(id, own().inputName)}
      onFocusIn={() => {
        isFocused = true;
      }}
      onFocusOut={(event) => {
        if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
        isFocused = false;
        const { name } = props;
        onceDrawn(
          () => root,
          (part) => {
            const isList = own().rows !== undefined;
            const refusal = isList ? undefined : refusalIn(part);
            if (!isList) session.refuse(new Map([[name, refusal]]));
            if (!refusal || !isPickingIn(part)) session.blur(name);
          },
        );
      }}
    >
      {draw ? (
        <For each={[form.resets()]}>
          {() => <AppControl own={own()} draw={draw} root={() => root} />}
        </For>
      ) : (
        <BuiltInControl own={own()} root={() => root} isFocused={() => isFocused} />
      )}
      <Show when={own().theirs !== undefined}>
        <div class="culmen-form__theirs">
          <span id={noteId}>{t("form.theirs", { value: own().theirs ?? "" })}</span>
          <Button
            variant="outline"
            size="sm"
            aria-describedby={noteId}
            disabled={form.isDisabled()}
            onClick={() => decide(session.takeTheirs)}
          >
            {t("form.useTheirs")}
          </Button>
          <Show when={form.savesOnChange()}>
            <Button
              variant="outline"
              size="sm"
              aria-describedby={noteId}
              disabled={form.isDisabled()}
              onClick={() => decide(session.keepMine)}
            >
              {t("form.keepMine")}
            </Button>
          </Show>
        </div>
      </Show>
      <Show when={peopleAt(form.there(), props.name)}>
        {(others) => (
          <div
            class="culmen-form__people"
            id={peopleId(id, own())}
            role="group"
            aria-label={t("form.here", { names: namesOf(others()) })}
          >
            <For each={others()} keyed={(person) => person.key}>
              {(person) => (
                <span
                  class="culmen-form__person"
                  dir="auto"
                  style={{ "--culmen-form-person": person().hue }}
                >
                  {person().name}
                </span>
              )}
            </For>
          </div>
        )}
      </Show>
    </div>
  );
}
