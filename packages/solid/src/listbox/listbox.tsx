import {
  createEffect,
  createMemo,
  createUniqueId,
  For,
  merge,
  omit,
  Show,
  type ComponentProps,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  createListboxController,
  Listbox as UiListbox,
  ListboxGroup,
  ListboxGroupLabel,
  ListboxItem,
} from "@ui-sdk/solid/listbox";
import {
  attributeChange,
  groupChoices,
  type ChangeDetails,
  type Choice,
  type ChoiceGroup,
  type Choices,
  type SpecProps,
} from "@culmen/core";
import type spec from "@culmen/core/specs/listbox";
import { createHelp } from "../help.ts";

type ListboxSpecProps = SpecProps<typeof spec>;

type ListboxValue<Multiple extends boolean> = Multiple extends true ? string[] : string | null;

export interface ListboxProps<Multiple extends boolean = false>
  extends
    ListboxSpecProps,
    Omit<
      ComponentProps<typeof UiListbox<string, boolean>>,
      | keyof ListboxSpecProps
      | "class"
      | "children"
      | "items"
      | "multiple"
      | "value"
      | "defaultValue"
      | "onValueChange"
      | "controller"
    > {
  class?: string;
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  items: Choices;
  multiple?: Multiple;
  value?: ListboxValue<Multiple>;
  defaultValue?: ListboxValue<Multiple>;
  onValueChange?: (value: ListboxValue<Multiple>, details: ChangeDetails) => void;
}

function Option(props: { item: Choice }) {
  return (
    <ListboxItem
      class="culmen-listbox__item"
      value={props.item.value}
      label={props.item.label}
      disabled={props.item.disabled ?? false}
    >
      {props.item.label}
    </ListboxItem>
  );
}

function Options(props: { items: readonly Choice[] }) {
  return (
    <For each={props.items} keyed={({ value }) => value}>
      {(item) => <Option item={item()} />}
    </For>
  );
}

const keyOf = (entry: Choice | ChoiceGroup) =>
  "type" in entry ? `group ${entry.label}` : `choice ${entry.value}`;

export function Listbox<Multiple extends boolean = false>(props: ListboxProps<Multiple>) {
  const merged = merge({ required: false, disabled: false, invalid: false } as const, props);
  const rest = omit(
    merged,
    "required",
    "disabled",
    "invalid",
    "class",
    "label",
    "description",
    "error",
    "items",
    "multiple",
    "value",
    "defaultValue",
    "onValueChange",
  );
  const id = createUniqueId();
  const help = createHelp(id, merged);
  const controller = createListboxController<string, boolean>();
  const entries = createMemo(() => groupChoices(merged.items));
  let root: HTMLDivElement | undefined;
  createEffect(
    () => {
      entries();
      return root?.querySelector<HTMLElement>(":focus");
    },
    (focused) => {
      if (focused?.isConnected && document.activeElement === document.body)
        focused.focus({ preventScroll: true });
    },
  );
  const state = (): { value?: string | string[] | null; defaultValue?: string | string[] | null } =>
    merged.value === undefined
      ? { defaultValue: merged.defaultValue ?? (merged.multiple ? [] : null) }
      : { value: merged.value };
  return (
    <div
      ref={root}
      class={["culmen-field", merged.class]}
      data-required={merged.required ? "" : undefined}
      data-disabled={merged.disabled ? "" : undefined}
      data-invalid={merged.invalid ? "" : undefined}
    >
      <span
        class="culmen-field__label culmen-listbox__label"
        id={`${id}-label`}
        onClick={() => controller.focus()}
      >
        {merged.label}
      </span>
      <UiListbox<string, boolean>
        {...rest}
        {...state()}
        controller={controller}
        class="culmen-listbox"
        aria-labelledby={`${id}-label`}
        aria-describedby={help.describedBy()}
        aria-invalid={merged.invalid ? "true" : undefined}
        multiple={merged.multiple ?? false}
        required={merged.required}
        disabled={merged.disabled}
        onValueChange={(value: string | string[] | null, details: ChangeDetails) =>
          merged.onValueChange?.(value as ListboxValue<Multiple>, attributeChange(details))
        }
      >
        <For each={entries()} keyed={keyOf}>
          {(entry) => {
            const group = () => {
              const current = entry();
              return "type" in current ? current : undefined;
            };
            return (
              <Show when={group()} fallback={<Option item={entry() as Choice} />}>
                {(shown) => (
                  <ListboxGroup class="culmen-listbox__group">
                    <ListboxGroupLabel class="culmen-listbox__group-label">
                      {shown().label}
                    </ListboxGroupLabel>
                    <Options items={shown().items} />
                  </ListboxGroup>
                )}
              </Show>
            );
          }}
        </For>
      </UiListbox>
      <Show when={help.description() !== undefined}>
        <p class="culmen-field__description" id={`${id}-description`}>
          {help.description()}
        </p>
      </Show>
      <Show when={help.error() !== undefined}>
        <p class="culmen-field__error" id={`${id}-error`}>
          {help.error()}
        </p>
      </Show>
    </div>
  );
}
