import { createMemo, createSignal, For, merge, omit, Show, type ComponentProps } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  Combobox as UiCombobox,
  ComboboxChip,
  ComboboxChipRemove,
  ComboboxChips,
  ComboboxContent,
  ComboboxCreate,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  createComboboxController,
} from "@ui-sdk/solid/combobox";
import { useAsyncOptions } from "@ui-sdk/solid/async-options";
import {
  choiceScore,
  comboboxMessages,
  attributeChange,
  groupChoices,
  keepEqual,
  type ChoiceGroup,
  toChoice,
  type ChangeDetails,
  type Choice,
  type Choices,
  type SpecProps,
} from "@culmen/core";
import type spec from "@culmen/core/specs/combobox";
import { ChoiceList } from "../choice-list.tsx";
import { Field } from "../field/field.tsx";
import { useMessages } from "../locale/locale.tsx";

type ComboboxSpecProps = SpecProps<typeof spec>;

export type ComboboxSize = NonNullable<ComboboxSpecProps["size"]>;

export type ComboboxItemData = Choice;

type ComboboxCreated = string | Choice | void;
type ComboboxValue<Multiple extends boolean> = Multiple extends true ? string[] : string | null;

export interface ComboboxProps<Multiple extends boolean = false>
  extends
    ComboboxSpecProps,
    Omit<
      ComponentProps<typeof ComboboxInput>,
      keyof ComboboxSpecProps | "name" | "class" | "render" | "value" | "multiple"
    > {
  class?: string;
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  items: Choices;
  name?: string;
  multiple?: Multiple;
  value?: ComboboxValue<Multiple>;
  defaultValue?: ComboboxValue<Multiple>;
  onValueChange?: (value: ComboboxValue<Multiple>, details: ChangeDetails) => void;
  search?: (text: string, options: { signal: AbortSignal }) => Promise<Choices>;
  onCreate?: (text: string) => ComboboxCreated | Promise<ComboboxCreated>;
  empty?: JSX.Element;
  triggerLabel?: string;
}

type Value = string | string[] | null;

const toList = (value: Value) => (Array.isArray(value) ? value : value === null ? [] : [value]);

function Option(props: { item: Choice }) {
  return (
    <ComboboxItem
      class="culmen-combobox__item"
      value={props.item.value}
      label={props.item.label}
      keywords={props.item.keywords ?? []}
      disabled={props.item.disabled ?? false}
    >
      {props.item.label}
    </ComboboxItem>
  );
}

function Group(props: { label: string; children: JSX.Element }) {
  return (
    <ComboboxGroup class="culmen-combobox__group">
      <ComboboxGroupLabel class="culmen-combobox__group-label">{props.label}</ComboboxGroupLabel>
      {props.children}
    </ComboboxGroup>
  );
}

export function Combobox<Multiple extends boolean = false>(props: ComboboxProps<Multiple>) {
  const { t } = useMessages(comboboxMessages);
  const merged = merge(
    {
      size: "md",
      required: false,
      disabled: false,
      invalid: false,
    } as const,
    props,
  );
  const rest = omit(
    merged,
    "size",
    "required",
    "disabled",
    "invalid",
    "label",
    "description",
    "error",
    "class",
    "items",
    "name",
    "value",
    "defaultValue",
    "onValueChange",
    "empty",
    "triggerLabel",
    "multiple",
    "search",
    "onCreate",
    "placeholder",
  );
  const controller = createComboboxController<string, boolean>();
  const found = useAsyncOptions(
    async (text: string, { signal }: { signal: AbortSignal }) => [
      ...((await merged.search?.(text, { signal })) ?? []),
    ],
    { minLength: 1 },
  );
  const searching = () => merged.search !== undefined && found.query.trim() !== "";
  const items = createMemo(() => {
    if (!searching()) return merged.items.map(toChoice);
    return found.status === "error" ? [] : found.items.map(toChoice);
  });
  const entries = createMemo<(Choice | ChoiceGroup)[]>((last) =>
    keepEqual(last, groupChoices(items())),
  );
  const [picked, setPicked] = createSignal<ReadonlyMap<string, Choice>>(new Map());
  const remember = (added: Choice[]) =>
    setPicked((known) => new Map([...known, ...added.map((item) => [item.value, item] as const)]));

  const [chosen, setChosen] = createSignal<Value>(merged.defaultValue ?? null);
  const [typed, setTyped] = createSignal<string | null>(null);
  const selected = (): Value => (merged.value === undefined ? chosen() : merged.value);
  const listed = (value: string) =>
    merged.items.map(toChoice).find((item) => item.value === value) ?? picked().get(value);
  const chosenItems = createMemo<ReadonlyMap<string, Choice>>(
    (known) =>
      new Map(
        toList(selected()).flatMap((value) => {
          const item = listed(value) ?? known?.get(value);
          return item ? [[value, item] as const] : [];
        }),
      ),
  );
  const itemOf = (value: string) => listed(value) ?? chosenItems().get(value);
  const labelOf = (value: string) => itemOf(value)?.label ?? value;
  const query = () => {
    const value = selected();
    return typed() ?? (typeof value === "string" ? itemOf(value)?.label : undefined) ?? "";
  };
  const state = (): { value?: Value; defaultValue?: Value; name?: string } => ({
    ...(merged.value === undefined
      ? { defaultValue: merged.defaultValue ?? (merged.multiple ? [] : null) }
      : { value: merged.value }),
    ...(merged.name === undefined ? {} : { name: merged.name }),
  });
  const change = (value: Value, details: ChangeDetails) => {
    const values = toList(value);
    remember(items().filter((item) => values.includes(item.value)));
    merged.onValueChange?.(value as ComboboxValue<Multiple>, attributeChange(details));
    if (!details.canceled) setChosen(value);
  };
  const create = async (text: string) => {
    const created = await merged.onCreate?.(text);
    if (!created) return;
    const item = toChoice(created);
    remember([item]);
    const { value } = item;
    controller.setValue(
      merged.multiple ? [...new Set([...toList(controller.getValue()), value])] : value,
      {
        reason: "item-press",
      },
    );
    if (typed()?.trim() === text) setTyped(null);
  };
  const creatable = () => {
    if (!merged.onCreate || (searching() && found.status === "loading")) return false;
    const text = query().trim().toLowerCase();
    return (
      !merged.multiple || !toList(selected()).some((value) => labelOf(value).toLowerCase() === text)
    );
  };
  const message = (empty: boolean) => {
    if (searching() && found.status === "loading") return t("combobox.loading");
    if (searching() && found.status === "error") return t("combobox.error");
    return empty ? (merged.empty ?? t("combobox.empty")) : null;
  };
  return (
    <Field
      class={merged.class}
      control={rest}
      label={merged.label}
      description={merged.description}
      error={merged.error}
      required={merged.required}
      disabled={merged.disabled}
      invalid={merged.invalid}
    >
      {(control) => {
        const input = () => (
          <>
            <ComboboxInput
              {...rest}
              {...control}
              placeholder={
                merged.multiple && toList(selected()).length > 0 ? undefined : merged.placeholder
              }
              class="culmen-combobox__input"
            />
            <ComboboxTrigger
              class="culmen-combobox__trigger"
              aria-label={merged.triggerLabel ?? t("combobox.trigger")}
            />
          </>
        );
        return (
          <UiCombobox<string, boolean>
            {...state()}
            multiple={merged.multiple ?? false}
            controller={controller}
            items={entries()}
            itemToLabel={labelOf}
            filter={merged.search ? false : choiceScore}
            status={searching() ? found.status : "idle"}
            required={merged.required}
            disabled={merged.disabled}
            query={query()}
            onQueryChange={(next, details) => {
              const isTyped = details.reason === "input-change" || details.reason === "imperative";
              setTyped(isTyped ? next : null);
              if (merged.search) found.setQuery(next, details);
            }}
            onValueChange={change}
          >
            <Show
              when={merged.multiple}
              fallback={
                <div class="culmen-combobox" data-size={merged.size}>
                  {input()}
                </div>
              }
            >
              <ComboboxChips class="culmen-combobox" data-size={merged.size} data-multiple="">
                <For each={toList(selected())}>
                  {(value) => (
                    <ComboboxChip class="culmen-combobox__chip" value={value}>
                      <span class="culmen-combobox__chip-label">{labelOf(value)}</span>
                      <ComboboxChipRemove
                        class="culmen-combobox__chip-remove"
                        aria-label={t("combobox.remove", { label: labelOf(value) })}
                      />
                    </ComboboxChip>
                  )}
                </For>
                {input()}
              </ComboboxChips>
            </Show>
            <ComboboxContent class="culmen-combobox__content">
              <ComboboxList>
                {(list) => (
                  <>
                    <ChoiceList
                      entries={list.items as (Choice | ChoiceGroup)[]}
                      option={Option}
                      group={Group}
                    />
                    <Show when={creatable()}>
                      <ComboboxCreate class="culmen-combobox__create" onCreate={create}>
                        {(created) => {
                          if (created.pending)
                            return t("combobox.creating", { text: created.query });
                          if (created.error)
                            return t("combobox.createError", { text: created.query });
                          return t("combobox.create", { text: created.query });
                        }}
                      </ComboboxCreate>
                    </Show>
                  </>
                )}
              </ComboboxList>
              <ComboboxEmpty class="culmen-combobox__empty">
                {(list) => message(list.empty)}
              </ComboboxEmpty>
            </ComboboxContent>
          </UiCombobox>
        );
      }}
    </Field>
  );
}
