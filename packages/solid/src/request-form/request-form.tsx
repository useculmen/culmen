import {
  createMemo,
  createSignal,
  flush,
  For,
  Match,
  merge,
  omit,
  onSettled,
  Show,
  Switch,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  announce,
  describeFormProblem,
  formChoice,
  formInputName,
  formInputValue,
  formProblems,
  formValues,
  keepEqual,
  requestFormMessages,
  type FormField,
  type FormFieldType,
  type FormProblem,
  type FormValues,
  type SpecProps,
} from "@culmen/core";
import type spec from "@culmen/core/specs/request-form";
import { Button } from "../button/button.tsx";
import { callHandler } from "../change.ts";
import { CheckboxGroup } from "../checkbox-group/checkbox-group.tsx";
import { Checkbox } from "../checkbox/checkbox.tsx";
import { useMessages } from "../locale/locale.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { RadioGroup } from "../radio-group/radio-group.tsx";
import { TextArea } from "../text-area/text-area.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { DayField } from "./day-field.tsx";

type RequestFormSpecProps = SpecProps<typeof spec>;

export interface RequestFormProps
  extends
    RequestFormSpecProps,
    Omit<
      JSX.FormHTMLAttributes<HTMLFormElement>,
      keyof RequestFormSpecProps | "children" | "onSubmit" | "title"
    > {
  title: string;
  fields: readonly FormField[];
  description?: string | undefined;
  submitLabel?: string | undefined;
  skipLabel?: string | undefined;
  onAnswer?: ((values: FormValues) => void) | undefined;
  onSkip?: (() => void) | undefined;
}

const mostRadios = 6;

const inputs: Partial<Record<FormFieldType, { type: string; step?: string }>> = {
  email: { type: "email" },
  url: { type: "url" },
  "date-time": { type: "datetime-local" },
  number: { type: "number", step: "any" },
  integer: { type: "number", step: "1" },
};

function FormControl(props: {
  field: FormField;
  name: string;
  error: string | undefined;
  disabled: boolean;
}) {
  const { t } = useMessages(requestFormMessages);
  const shared = () => ({
    label: props.field.label,
    description: props.field.description,
    name: props.name,
    required:
      props.field.required === true && (props.field.type !== "choices" || !!props.field.min),
    invalid: props.error !== undefined,
    error: props.error,
  });
  const started = () => {
    const defaultValue = formInputValue(props.field);
    return defaultValue === undefined ? {} : { defaultValue };
  };
  let input: HTMLInputElement | undefined;
  onSettled(() => {
    const { defaultValue } = started();
    if (props.field.type === "date-time" && input && defaultValue !== undefined)
      input.defaultValue = defaultValue;
  });
  const items = () =>
    (props.field.options ?? []).map(({ label, description }, index) => ({
      value: String(index),
      label,
      ...(description === undefined ? {} : { description }),
    }));
  const choices = () =>
    props.field.required ? items() : [...items(), { value: "", label: t("requestForm.none") }];
  const chosen = () => formChoice(props.field, props.field.value);
  const isLong = () =>
    items().length > mostRadios &&
    !props.field.options?.some(({ description }) => description !== undefined);
  const startsChosen = () =>
    typeof props.field.value === "object"
      ? props.field.value.flatMap((value) => formChoice(props.field, value) ?? [])
      : [];
  return (
    <Switch
      fallback={
        <TextField
          {...shared()}
          {...(inputs[props.field.type] ?? { type: "text" })}
          {...started()}
          ref={(element) => {
            input = element;
          }}
        />
      }
    >
      <Match when={props.field.type === "text" && String(props.field.value).includes("\n")}>
        <TextArea {...shared()} {...started()} rows={4} />
      </Match>
      <Match when={props.field.type === "date"}>
        <DayField
          {...shared()}
          defaultValue={formInputValue(props.field) ?? ""}
          disabled={props.disabled}
        />
      </Match>
      <Match when={props.field.type === "boolean"}>
        <Checkbox
          name={props.name}
          description={props.field.description}
          defaultChecked={props.field.value === true}
        >
          {props.field.label}
        </Checkbox>
      </Match>
      <Match when={props.field.type === "choices"}>
        <CheckboxGroup {...shared()} items={items()} defaultValue={startsChosen()} />
      </Match>
      <Match when={props.field.type === "choice" && isLong()}>
        <NativeSelect
          {...shared()}
          items={choices()}
          placeholder={t("requestForm.choose")}
          defaultValue={chosen() ?? ""}
        />
      </Match>
      <Match when={props.field.type === "choice"}>
        <RadioGroup
          {...shared()}
          items={choices()}
          defaultValue={chosen() ?? (props.field.required ? null : "")}
        />
      </Match>
    </Switch>
  );
}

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

const isEnteringDay = () => !!document.activeElement?.closest(".culmen-date-picker");

export function RequestForm(props: RequestFormProps) {
  const { t } = useMessages(requestFormMessages);
  const merged = merge({ disabled: false } as const, props);
  const request = createMemo<Pick<RequestFormProps, "title" | "description" | "fields">>((last) =>
    keepEqual(last, {
      title: merged.title,
      description: merged.description,
      fields: merged.fields,
    }),
  );
  const [problems, setProblems] = createSignal<ReadonlyMap<string, FormProblem>>(() => {
    request();
    return new Map();
  });
  const rest = omit(
    merged,
    "disabled",
    "title",
    "fields",
    "description",
    "submitLabel",
    "skipLabel",
    "onAnswer",
    "onSkip",
    "onInput",
    "class",
  );
  const settle = (name: string | undefined) => {
    if (name === undefined || !problems().has(name)) return;
    setProblems((all) => new Map([...all].filter(([other]) => other !== name)));
  };
  const submit = (form: HTMLFormElement) => {
    const values = formValues(merged.fields, new FormData(form));
    const found = new Map([
      ...formProblems(merged.fields, values),
      ...unreadable(form, merged.fields),
    ]);
    setProblems(found);
    if (found.size === 0) return merged.onAnswer?.(values);
    flush();
    const first = merged.fields.findIndex(({ name }) => found.has(name));
    const input = controlNamed(form, formInputName(first));
    if (input !== document.activeElement) return input?.focus();
    announce(describeFormProblem(found.get(merged.fields[first]!.name)!, t), {
      priority: "now",
      from: form,
    });
  };
  return (
    <form
      {...rest}
      class={["culmen-request-form", merged.class]}
      novalidate
      onInput={(event) => {
        callHandler(merged.onInput, event);
        const input = nameOf(event.target);
        settle(merged.fields.find((_, index) => formInputName(index) === input)?.name);
      }}
      onSubmit={(event) => {
        event.preventDefault();
        submit(event.currentTarget);
      }}
    >
      <fieldset class="culmen-request-form__group" disabled={merged.disabled}>
        <legend class="culmen-request-form__title">{merged.title}</legend>
        <Show when={merged.description}>
          <p class="culmen-request-form__description">{merged.description}</p>
        </Show>
        <div class="culmen-request-form__fields">
          <Show when={request()} keyed>
            {({ fields }) => (
              <For each={fields} keyed={({ name }) => name}>
                {(field, index) => (
                  <FormControl
                    field={field()}
                    name={formInputName(index())}
                    disabled={merged.disabled}
                    error={(() => {
                      const problem = problems().get(field().name);
                      return problem && describeFormProblem(problem, t);
                    })()}
                  />
                )}
              </For>
            )}
          </Show>
        </div>
        <div
          class="culmen-request-form__actions"
          onMouseDown={(event) => {
            if (isEnteringDay()) event.preventDefault();
          }}
        >
          <Button
            class="culmen-request-form__submit"
            type="submit"
            size="sm"
            onClick={(event) => {
              if (!isEnteringDay()) return;
              event.currentTarget.focus();
              flush();
            }}
          >
            {merged.submitLabel ?? t("requestForm.submit")}
          </Button>
          <Show when={merged.onSkip}>
            {(onSkip) => (
              <Button
                class="culmen-request-form__skip"
                variant="ghost"
                size="sm"
                onClick={() => onSkip()()}
              >
                {merged.skipLabel ?? t("requestForm.skip")}
              </Button>
            )}
          </Show>
        </div>
      </fieldset>
    </form>
  );
}
