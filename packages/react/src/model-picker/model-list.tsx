"use client";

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
} from "@ui-sdk/react/select";
import { useEffect, useMemo, useState } from "react";
import { useMessages } from "../locale/locale.tsx";
import type { ModelListProps } from "./types.ts";

function ModelOption({ model }: { model: Model }) {
  const { value, label, disabled = false, description, abilities = [] } = model;
  return (
    <SelectItem
      className="culmen-select__item culmen-model-picker__item"
      value={value}
      label={label}
      disabled={disabled}
    >
      <span className="culmen-model-picker__name">{label}</span>
      {description && <span className="culmen-model-picker__description">{description}</span>}
      {abilities.length > 0 && (
        <span className="culmen-model-picker__abilities">
          {abilities.map((ability) => (
            <span key={ability} className="culmen-model-picker__ability">
              {ability}
            </span>
          ))}
        </span>
      )}
    </SelectItem>
  );
}

export function ModelList({
  anchor,
  label,
  models,
  chosen,
  multiple,
  open,
  onClose,
  onPick,
}: ModelListProps) {
  const { t } = useMessages(modelPickerMessages);
  const [controller] = useState(createSelectController<string, boolean>);
  useEffect(() => {
    if (open) controller.open();
    else controller.close();
  }, [controller, open]);
  const entries = useMemo(() => modelChoices(models), [models]);
  const known = useMemo(() => new Map(models.map((model) => [model.value, model])), [models]);
  const option = ({ value }: Choice) => <ModelOption key={value} model={known.get(value)!} />;
  const options = (shown: readonly (Choice | ChoiceGroup)[]) =>
    shown.map((entry) =>
      "type" in entry ? (
        <SelectGroup key={`group ${entry.label}`} className="culmen-select__group">
          <SelectGroupLabel className="culmen-select__group-label">{entry.label}</SelectGroupLabel>
          {entry.items.map(option)}
        </SelectGroup>
      ) : (
        option(entry)
      ),
    );
  return (
    <UiSelect<string, boolean>
      controller={controller}
      multiple={multiple}
      items={entries}
      filter={choiceScore}
      value={multiple ? [...chosen] : (chosen[0] ?? null)}
      onOpenChange={(next) => !next && onClose()}
      onValueChange={(value: string | string[] | null, details: ChangeDetails) =>
        onPick(
          Array.isArray(value) ? value : value === null ? [] : [value],
          attributeChange(details),
        )
      }
    >
      <SelectContent
        className="culmen-select__content culmen-model-picker__content"
        anchor={anchor}
        align="start"
        finalFocus={() => anchor}
        aria-label={label}
      >
        {models.length > searchableModels ? (
          <>
            <SelectInput
              className="culmen-select__search"
              aria-label={t("modelPicker.search")}
              placeholder={t("modelPicker.search")}
            />
            <SelectList aria-label={label}>
              {(list) => options(list.items as (Choice | ChoiceGroup)[])}
            </SelectList>
            <SelectEmpty className="culmen-select__empty">{t("modelPicker.empty")}</SelectEmpty>
          </>
        ) : (
          options(entries)
        )}
      </SelectContent>
    </UiSelect>
  );
}
