"use client";

import { treeSelectMessages, type ChangeDetails } from "@culmen/core";
import {
  changeFrom,
  chosenValues,
  createTreeChoices,
  describeChosen,
  firstChosenRow,
  type TreeSelectValue,
} from "@culmen/core/controls";
import { PopoverTrigger } from "@ui-sdk/react/popover";
import { createTreeController } from "@ui-sdk/react/tree";
import { useMemo, useRef, useState } from "react";
import { Field } from "../field/field.tsx";
import { useFormReset } from "../form-reset.ts";
import { useMessages } from "../locale/locale.tsx";
import { ignoreHeldEnter } from "../menu/held-enter.ts";
import { Content, Root as Popover } from "../popover/popover.tsx";
import { mergeRefs } from "../refs.ts";
import { Root as Tree } from "../tree/tree.tsx";
import { useKept } from "../use-kept.ts";
import type { TreeSelectProps, TreeSelectValueOf } from "./types.ts";

const isSame = (one: TreeSelectValue, other: TreeSelectValue) =>
  JSON.stringify(one) === JSON.stringify(other);

export function TreeSelect<Multiple extends boolean = false>({
  size = "md",
  required = false,
  disabled = false,
  invalid = false,
  readOnly = false,
  label,
  description,
  error,
  className,
  items: givenItems,
  placeholder = "",
  name,
  multiple,
  clearable = false,
  value,
  defaultValue,
  onValueChange,
  defaultExpanded = [],
  defaultOpen = false,
  onKeyDown,
  ref,
  ...rest
}: TreeSelectProps<Multiple>) {
  const { t, locale } = useMessages(treeSelectMessages);
  const [tree] = useState(createTreeController);
  const trigger = useRef<HTMLButtonElement>(null);
  const attach = useMemo(() => mergeRefs(trigger, ref), [ref]);
  const popup = useRef<HTMLDivElement>(null);
  const [isOpen, setOpen] = useState(defaultOpen);
  if (isOpen && (readOnly || disabled)) setOpen(false);
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [own, setOwn] = useState<TreeSelectValue>();

  const none: TreeSelectValue = multiple ? [] : null;
  const first: TreeSelectValue = defaultValue ?? none;
  const chosen = own === undefined ? first : own;
  const held = useKept<TreeSelectValue>(value === undefined ? chosen : value);
  const items = useKept(givenItems);
  const choices = createTreeChoices(items);
  const names = choices.namesOf(held);
  const isEmpty = names.length === 0;
  const values = chosenValues(held);

  const report = (next: TreeSelectValue, details: ChangeDetails) =>
    onValueChange?.(next as TreeSelectValueOf<Multiple>, details);
  const change = (next: TreeSelectValue, details: ChangeDetails) => {
    report(next, details);
    if (!details.canceled && value === undefined) setOwn(next);
    return !details.canceled;
  };
  const pick = (next: string | null, details: ChangeDetails) => {
    if (next === null) details.cancel();
    if (next === null || change(next, details)) setOpen(false);
  };
  useFormReset(trigger, () => {
    if (value !== undefined) return;
    setOwn(undefined);
    if (!isSame(held, first)) report(first, changeFrom("reset"));
  });

  const shared = {
    items: items as TreeSelectProps["items"][number][],
    defaultExpanded: choices.openFor(held, expanded),
    onExpandedChange: (next: string[]) => setExpanded(next),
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
      {(control) => (
        <Popover
          open={isOpen}
          presentation="auto"
          onOpenChange={(next, details) => {
            if (next && readOnly) details.cancel();
            else setOpen(next);
          }}
        >
          <div
            className="culmen-select__control culmen-tree-select"
            data-size={size}
            data-read-only={readOnly ? "" : undefined}
          >
            <PopoverTrigger
              {...rest}
              ref={attach}
              id={control.id}
              role="combobox"
              aria-labelledby={control["aria-labelledby"]}
              aria-describedby={control["aria-describedby"]}
              aria-invalid={control["aria-invalid"]}
              aria-required={required ? "true" : undefined}
              aria-readonly={readOnly ? "true" : undefined}
              className="culmen-select"
              data-size={size}
              disabled={disabled}
              onKeyDown={(event) => {
                onKeyDown?.(event);
                ignoreHeldEnter(event);
                if (event.defaultPrevented || event.key !== "ArrowDown") return;
                event.preventDefault();
                if (!readOnly) setOpen(true);
              }}
            >
              <span className="culmen-select__value" data-placeholder={isEmpty ? "" : undefined}>
                {isEmpty ? placeholder : describeChosen(names, t, locale, readOnly)}
              </span>
            </PopoverTrigger>
            {clearable && !isEmpty && !readOnly && !disabled && (
              <button
                className="culmen-select__clear"
                type="button"
                aria-label={t("treeSelect.clear")}
                onClick={(event) => {
                  if (change(none, changeFrom("clear-press", event.nativeEvent)))
                    trigger.current!.focus();
                }}
              />
            )}
            {required && !readOnly && (
              <input
                className="culmen-tree-select__required"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                required
                value={values.join()}
                disabled={disabled}
                onChange={() => {}}
                onFocus={() => trigger.current!.focus()}
              />
            )}
            {name &&
              (multiple ? values : [values[0] ?? ""]).map((one) => (
                <input
                  key={multiple ? one : "one"}
                  type="hidden"
                  name={name}
                  value={one}
                  disabled={disabled}
                />
              ))}
          </div>
          <Content
            ref={popup}
            className="culmen-tree-select__content"
            align="start"
            sideOffset={4}
            onKeyDownCapture={ignoreHeldEnter}
            aria-labelledby={control["aria-labelledby"]}
            initialFocus={() => firstChosenRow(popup.current)}
          >
            {items.length === 0 ? (
              <p className="culmen-tree-select__empty">{t("treeSelect.empty")}</p>
            ) : multiple ? (
              <Tree<"none">
                {...shared}
                aria-labelledby={control["aria-labelledby"]}
                mode="none"
                checkable
                controller={tree}
                checked={[...values]}
                onCheckedChange={(next, details) =>
                  change(choices.withUnknown(held, next), details)
                }
                onAction={(one, { event }) => {
                  if (!choices.isBranch(one))
                    tree.setChecked(choices.toggle(held, one), {
                      reason: "item-press",
                      ...(event && { event }),
                    });
                }}
              />
            ) : (
              <Tree
                {...shared}
                aria-labelledby={control["aria-labelledby"]}
                expandOnPress={false}
                value={values[0] ?? null}
                onValueChange={pick}
                onAction={(one) => {
                  if (one === held) setOpen(false);
                }}
              />
            )}
          </Content>
        </Popover>
      )}
    </Field>
  );
}
