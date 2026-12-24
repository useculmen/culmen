"use client";

import { modelPickerMessages, type ChangeDetails } from "@culmen/core";
import { useMemo, useRef, useState } from "react";
import { classes } from "../classes.ts";
import { useLazyMenu } from "../lazy-menu.ts";
import { useMessages } from "../locale/locale.tsx";
import { mergeRefs } from "../refs.ts";
import type { ChosenModels, ModelPickerProps } from "./types.ts";

const toList = (value: string | readonly string[] | null | undefined): readonly string[] =>
  typeof value === "string" ? [value] : (value ?? []);

const loadList = () => import("./model-list.tsx");

export function ModelPicker<Multiple extends boolean = false>({
  size = "md",
  disabled = false,
  models,
  multiple,
  value,
  defaultValue,
  onValueChange,
  "aria-label": givenLabel,
  className,
  ref,
  onPointerEnter,
  onFocus,
  onBlur,
  onClick,
  onKeyDown,
  ...rest
}: ModelPickerProps<Multiple>) {
  const { locale, t } = useMessages(modelPickerMessages);
  const [own, setOwn] = useState(() => toList(defaultValue));
  const button = useRef<HTMLButtonElement>(null);
  const { open, loaded, close, trigger } = useLazyMenu(button, loadList);
  const attach = useMemo(() => mergeRefs(button, ref), [ref]);
  const chosen = value === undefined ? own : toList(value);
  const labels = chosen.map((id) => models.find((model) => model.value === id)?.label ?? id);
  const label = givenLabel ?? t("modelPicker.label");
  const shown =
    labels.length > 1
      ? t("modelPicker.count", { count: labels.length })
      : (labels[0] ?? t("modelPicker.choose"));
  const named =
    labels.length > 1
      ? `${shown}, ${new Intl.ListFormat(locale, { type: "conjunction" }).format(labels)}`
      : shown;
  const pick = (values: string[], details: ChangeDetails) => {
    onValueChange?.((multiple ? values : (values[0] ?? null)) as ChosenModels<Multiple>, details);
    if (value === undefined && !details.canceled) setOwn(values);
  };
  return (
    <>
      <button
        {...rest}
        ref={attach}
        className={classes("culmen-model-picker", className)}
        type="button"
        disabled={disabled}
        data-size={size}
        aria-haspopup="listbox"
        aria-expanded={trigger["aria-expanded"]}
        aria-label={t("modelPicker.named", { label, models: named })}
        onPointerEnter={(event) => {
          onPointerEnter?.(event);
          trigger.onPointerEnter();
        }}
        onFocus={(event) => {
          onFocus?.(event);
          trigger.onFocus();
        }}
        onBlur={(event) => {
          onBlur?.(event);
          trigger.onBlur();
        }}
        onClick={(event) => {
          onClick?.(event);
          trigger.onClick(event);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          trigger.onKeyDown(event);
        }}
      >
        <span className="culmen-model-picker__value">{shown}</span>
      </button>
      {loaded && (
        <loaded.ModelList
          anchor={loaded.anchor}
          label={label}
          models={models}
          chosen={chosen}
          multiple={multiple ?? false}
          open={open !== null}
          onClose={close}
          onPick={pick}
        />
      )}
    </>
  );
}
