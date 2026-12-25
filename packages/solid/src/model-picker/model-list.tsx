import {
  createSelectController,
  Select as UiSelect,
  SelectContent,
  SelectEmpty,
  SelectGroup,
  SelectGroupLabel,
  SelectInput,
  SelectItem,
  SelectList,
} from "@ui-sdk/solid/select";
import {
  choiceScore,
  attributeChange,
  modelChoices,
  modelPickerMessages,
  searchableModels,
  type ChangeDetails,
  type Choice,
  type ChoiceGroup,
  type Model,
} from "@culmen/core";
import { createEffect, createMemo, For, Show } from "solid-js";
import { useMessages } from "../locale/locale.tsx";

export interface ModelListProps {
  anchor: HTMLElement;
  label: string;
  models: readonly Model[];
  chosen: readonly string[];
  multiple: boolean;
  open: boolean;
  onClose: () => void;
  onPick: (values: string[], details: ChangeDetails) => void;
}

function ModelOption(props: { model: Model | undefined }) {
  return (
    <Show when={props.model}>
      {(model) => (
        <SelectItem
          class="culmen-select__item culmen-model-picker__item"
          value={model().value}
          label={model().label}
          disabled={model().disabled ?? false}
        >
          <span class="culmen-model-picker__name">{model().label}</span>
          <Show when={model().description}>
            <span class="culmen-model-picker__description">{model().description}</span>
          </Show>
          <Show when={model().abilities?.length}>
            <span class="culmen-model-picker__abilities">
              <For each={model().abilities}>
                {(ability) => <span class="culmen-model-picker__ability">{ability}</span>}
              </For>
            </span>
          </Show>
        </SelectItem>
      )}
    </Show>
  );
}

export function ModelList(props: ModelListProps) {
  const { t } = useMessages(modelPickerMessages);
  const controller = createSelectController();
  const entries = createMemo(() => modelChoices(props.models));
  const models = createMemo(() => new Map(props.models.map((model) => [model.value, model])));
  createEffect(
    () => props.open,
    (open) => {
      if (open) controller.open();
      else controller.close();
    },
  );
  const find = (entry: Choice | ChoiceGroup) =>
    "type" in entry ? undefined : models().get(entry.value);
  const options = (shown: () => readonly (Choice | ChoiceGroup)[]) => (
    <For each={shown()} keyed={(entry) => ("type" in entry ? `group ${entry.label}` : entry.value)}>
      {(entry) => (
        <Show when={"type" in entry()} fallback={<ModelOption model={find(entry())} />}>
          <SelectGroup class="culmen-select__group">
            <SelectGroupLabel class="culmen-select__group-label">{entry().label}</SelectGroupLabel>
            <For each={(entry() as ChoiceGroup).items} keyed={(item) => item.value}>
              {(item) => <ModelOption model={find(item())} />}
            </For>
          </SelectGroup>
        </Show>
      )}
    </For>
  );
  return (
    <UiSelect<string, boolean>
      controller={controller}
      multiple={props.multiple}
      items={entries()}
      filter={choiceScore}
      value={props.multiple ? [...props.chosen] : (props.chosen[0] ?? null)}
      onOpenChange={(open) => !open && props.onClose()}
      onValueChange={(value: string | string[] | null, details: ChangeDetails) =>
        props.onPick(
          Array.isArray(value) ? value : value === null ? [] : [value],
          attributeChange(details),
        )
      }
    >
      <SelectContent
        class="culmen-select__content culmen-model-picker__content"
        anchor={props.anchor}
        align="start"
        finalFocus={() => props.anchor}
        aria-label={props.label}
      >
        <Show when={props.models.length > searchableModels} fallback={options(entries)}>
          <SelectInput
            class="culmen-select__search"
            aria-label={t("modelPicker.search")}
            placeholder={t("modelPicker.search")}
          />
          <SelectList aria-label={props.label}>
            {(list) => options(() => list.items as (Choice | ChoiceGroup)[])}
          </SelectList>
          <SelectEmpty class="culmen-select__empty">{t("modelPicker.empty")}</SelectEmpty>
        </Show>
      </SelectContent>
    </UiSelect>
  );
}
