"use client";

import {
  choiceScore,
  attributeChange,
  comboboxMessages,
  groupChoices,
  toChoice,
  type ChangeDetails,
  type Choice,
  type ChoiceGroup,
} from "@culmen/core";
import { useAsyncOptions } from "@ui-sdk/react/async-options";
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
} from "@ui-sdk/react/combobox";
import { useMemo, useState, type ReactNode } from "react";
import { ChoiceList } from "../choice-list.tsx";
import { defined } from "../defined.ts";
import { Field } from "../field/field.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { ComboboxProps, ComboboxValue } from "./types.ts";

type Value = string | string[] | null;

const toList = (value: Value) => (Array.isArray(value) ? value : value === null ? [] : [value]);

const byValue = (items: readonly Choice[]) => new Map(items.map((item) => [item.value, item]));

const typing: ReadonlySet<string> = new Set(["input-change", "imperative"]);

const none: ReadonlyMap<string, Choice> = new Map();

function Option({ item }: { item: Choice }) {
  return (
    <ComboboxItem
      className="culmen-combobox__item"
      value={item.value}
      label={item.label}
      keywords={item.keywords ?? []}
      disabled={item.disabled ?? false}
    >
      {item.label}
    </ComboboxItem>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ComboboxGroup className="culmen-combobox__group">
      <ComboboxGroupLabel className="culmen-combobox__group-label">{label}</ComboboxGroupLabel>
      {children}
    </ComboboxGroup>
  );
}

export function Combobox<Multiple extends boolean = false>({
  size = "md",
  required = false,
  disabled = false,
  invalid = false,
  label,
  description,
  error,
  className,
  items,
  name,
  multiple,
  value,
  defaultValue,
  onValueChange,
  search,
  onCreate,
  empty,
  triggerLabel,
  placeholder,
  ...rest
}: ComboboxProps<Multiple>) {
  const { t } = useMessages(comboboxMessages);
  const [controller] = useState(createComboboxController<string, boolean>);
  const found = useAsyncOptions(
    async (text: string, { signal }: { signal: AbortSignal }) => [
      ...((await search?.(text, { signal })) ?? []),
    ],
    { minLength: 1 },
  );
  const isSearching = search !== undefined && found.query.trim() !== "";
  const status = isSearching ? found.status : "idle";
  const offered = isSearching ? found.items : items;
  const choices = useMemo(
    () => (status === "error" ? [] : offered.map(toChoice)),
    [status, offered],
  );
  const entries = useMemo(() => groupChoices(choices), [choices]);
  const given = useMemo(() => byValue(items.map(toChoice)), [items]);
  const [picked, setPicked] = useState(none);
  const itemOf = (wanted: string) => given.get(wanted) ?? picked.get(wanted);
  const labelOf = (wanted: string) => itemOf(wanted)?.label ?? wanted;
  const remember = (added: Choice[]) =>
    setPicked((known) => new Map([...known, ...byValue(added)]));

  const [chosen, setChosen] = useState<Value>(defaultValue ?? null);
  const [typed, setTyped] = useState<string | null>(null);
  const selected: Value = value === undefined ? chosen : value;
  const shown = toList(selected).flatMap((one) => given.get(one) ?? []);
  if (shown.some((item) => picked.get(item.value)?.label !== item.label)) remember(shown);
  const query = typed ?? (typeof selected === "string" ? itemOf(selected)?.label : undefined) ?? "";
  const state: { value?: Value; defaultValue?: Value } =
    value === undefined ? { defaultValue: defaultValue ?? (multiple ? [] : null) } : { value };

  const change = (next: Value, details: ChangeDetails) => {
    const values = toList(next);
    remember(choices.filter((item) => values.includes(item.value)));
    onValueChange?.(next as ComboboxValue<Multiple>, attributeChange(details));
    if (!details.canceled) setChosen(next);
  };
  const create = async (text: string) => {
    const created = await onCreate?.(text);
    if (!created) return;
    const item = toChoice(created);
    remember([item]);
    controller.setValue(
      multiple ? [...new Set([...toList(controller.getValue()), item.value])] : item.value,
      { reason: "item-press" },
    );
    setTyped((now) => (now?.trim() === text ? null : now));
  };
  const isTaken =
    multiple &&
    toList(selected).some((one) => labelOf(one).toLowerCase() === query.trim().toLowerCase());
  const canCreate = onCreate !== undefined && status !== "loading" && !isTaken;
  const message = (isEmpty: boolean) => {
    if (status === "loading") return t("combobox.loading");
    if (status === "error") return t("combobox.error");
    return isEmpty ? (empty ?? t("combobox.empty")) : null;
  };
  return (
    <Field
      className={className}
      control={rest}
      label={label}
      description={description}
      error={error}
      required={required}
      disabled={disabled}
      invalid={invalid}
    >
      {(control) => {
        const input = (
          <>
            <ComboboxInput
              {...rest}
              {...control}
              placeholder={multiple && toList(selected).length > 0 ? undefined : placeholder}
              className="culmen-combobox__input"
            />
            <ComboboxTrigger
              className="culmen-combobox__trigger"
              aria-label={triggerLabel ?? t("combobox.trigger")}
            />
          </>
        );
        return (
          <UiCombobox<string, boolean>
            {...state}
            {...defined({ name })}
            multiple={multiple ?? false}
            controller={controller}
            items={entries}
            itemToLabel={labelOf}
            filter={search ? false : choiceScore}
            status={status}
            required={required}
            disabled={disabled}
            query={query}
            onQueryChange={(next, details) => {
              setTyped(typing.has(details.reason) ? next : null);
              if (search) found.setQuery(next, details);
            }}
            onValueChange={change}
          >
            {multiple ? (
              <ComboboxChips className="culmen-combobox" data-size={size} data-multiple="">
                {toList(selected).map((one) => (
                  <ComboboxChip key={one} className="culmen-combobox__chip" value={one}>
                    <span className="culmen-combobox__chip-label">{labelOf(one)}</span>
                    <ComboboxChipRemove
                      className="culmen-combobox__chip-remove"
                      aria-label={t("combobox.remove", { label: labelOf(one) })}
                    />
                  </ComboboxChip>
                ))}
                {input}
              </ComboboxChips>
            ) : (
              <div className="culmen-combobox" data-size={size}>
                {input}
              </div>
            )}
            <ComboboxContent className="culmen-combobox__content">
              <ComboboxList>
                {(list) => (
                  <>
                    <ChoiceList
                      entries={list.items as (Choice | ChoiceGroup)[]}
                      option={Option}
                      group={Group}
                    />
                    {canCreate && (
                      <ComboboxCreate className="culmen-combobox__create" onCreate={create}>
                        {({ pending, error: problem, query: text }) => {
                          if (pending) return t("combobox.creating", { text });
                          if (problem) return t("combobox.createError", { text });
                          return t("combobox.create", { text });
                        }}
                      </ComboboxCreate>
                    )}
                  </>
                )}
              </ComboboxList>
              <ComboboxEmpty className="culmen-combobox__empty">
                {(list) => message(list.empty)}
              </ComboboxEmpty>
            </ComboboxContent>
          </UiCombobox>
        );
      }}
    </Field>
  );
}
