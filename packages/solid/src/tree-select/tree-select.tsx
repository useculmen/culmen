import {
  createEffect,
  createMemo,
  createSignal,
  For,
  merge,
  omit,
  Show,
  untrack,
  type ComponentProps,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import { PopoverTrigger } from "@ui-sdk/solid/popover";
import { createTreeController } from "@ui-sdk/solid/tree";
import { keepEqual, treeSelectMessages, type ChangeDetails, type SpecProps } from "@culmen/core";
import {
  changeFrom,
  chosenValues,
  createTreeChoices,
  describeChosen,
  firstChosenRow,
  type TreeSelectValue,
} from "@culmen/core/controls";
import type spec from "@culmen/core/specs/tree-select";
import { callHandler, createResetEffect } from "../change.ts";
import { Field } from "../field/field.tsx";
import { ignoreHeldEnter } from "../held-enter.ts";
import { useMessages } from "../locale/locale.tsx";
import { Popover } from "../popover/popover.tsx";
import { Tree, type TreeItemData } from "../tree/tree.tsx";

type TreeSelectSpecProps = SpecProps<typeof spec>;

export type TreeSelectSize = NonNullable<TreeSelectSpecProps["size"]>;

export type TreeSelectItemData = TreeItemData;

type TreeSelectValueOf<Multiple extends boolean> = Multiple extends true ? string[] : string | null;

export interface TreeSelectProps<Multiple extends boolean = false>
  extends
    TreeSelectSpecProps,
    Omit<
      ComponentProps<typeof PopoverTrigger>,
      | keyof TreeSelectSpecProps
      | "value"
      | "children"
      | "class"
      | "controller"
      | "focusableWhenDisabled"
      | "name"
      | "payload"
      | "render"
      | "shortcut"
      | "type"
    > {
  class?: string;
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  items: readonly TreeSelectItemData[];
  placeholder?: string;
  name?: string;
  multiple?: Multiple;
  clearable?: boolean;
  value?: TreeSelectValueOf<Multiple>;
  defaultValue?: TreeSelectValueOf<Multiple>;
  onValueChange?: (value: TreeSelectValueOf<Multiple>, details: ChangeDetails) => void;
  defaultExpanded?: readonly string[];
  defaultOpen?: boolean;
}

export function TreeSelect<Multiple extends boolean = false>(props: TreeSelectProps<Multiple>) {
  const { t, locale } = useMessages(treeSelectMessages);
  const merged = merge(
    { size: "md", required: false, disabled: false, invalid: false, readOnly: false } as const,
    props,
  );
  const rest = omit(
    merged,
    "size",
    "required",
    "disabled",
    "invalid",
    "readOnly",
    "label",
    "description",
    "error",
    "class",
    "items",
    "placeholder",
    "name",
    "multiple",
    "clearable",
    "value",
    "defaultValue",
    "onValueChange",
    "defaultExpanded",
    "defaultOpen",
    "onKeyDown",
    "ref",
  );
  const tree = createTreeController();
  let trigger!: HTMLButtonElement;
  let popup: HTMLDivElement | undefined;
  let expanded: readonly string[] | undefined;

  const [isOpen, setOpen] = createSignal(untrack(() => props.defaultOpen ?? false));
  const [own, setOwn] = createSignal<TreeSelectValue>();
  const first = (): TreeSelectValue => merged.defaultValue ?? (merged.multiple ? [] : null);
  const held = createMemo<TreeSelectValue>((last) => {
    const chosen = own();
    const value: TreeSelectValue | undefined = merged.value;
    return keepEqual(last, value === undefined ? (chosen === undefined ? first() : chosen) : value);
  });
  const items = createMemo<readonly TreeSelectItemData[]>((last) => keepEqual(last, merged.items));
  const choices = createMemo(() => createTreeChoices(items()));
  const names = createMemo(() => choices().namesOf(held()));
  const isEmpty = () => names().length === 0;

  const change = (next: TreeSelectValue, details: ChangeDetails) => {
    merged.onValueChange?.(next as TreeSelectValueOf<Multiple>, details);
    if (!details.canceled && merged.value === undefined) setOwn(next);
    return !details.canceled;
  };
  const pick = (value: string | null, details: ChangeDetails) => {
    if (value === null) details.cancel();
    if (value === null || change(value, details)) setOpen(false);
  };
  const open = () => {
    if (!merged.readOnly) setOpen(true);
  };

  createEffect(
    () => merged.readOnly || merged.disabled,
    (isLocked) => {
      if (isLocked) setOpen(false);
    },
  );
  createResetEffect(
    () => trigger,
    () => {
      if (merged.value !== undefined) return;
      const last = held();
      setOwn(undefined);
      if (keepEqual(last, first()) !== last)
        merged.onValueChange?.(first() as TreeSelectValueOf<Multiple>, changeFrom("reset"));
    },
  );

  const openBranches = () => choices().openFor(held(), expanded ?? merged.defaultExpanded ?? []);
  const keepExpanded = (next: string[]) => {
    expanded = next;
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
      {(control) => (
        <Popover.Root
          open={isOpen()}
          presentation="auto"
          onOpenChange={(next, details) => {
            if (next && merged.readOnly) details.cancel();
            else setOpen(next);
          }}
        >
          <div
            class="culmen-select__control culmen-tree-select"
            data-size={merged.size}
            data-read-only={merged.readOnly ? "" : undefined}
          >
            <PopoverTrigger
              {...rest}
              ref={[(element: HTMLButtonElement) => (trigger = element), merged.ref]}
              id={control.id}
              role="combobox"
              aria-labelledby={control["aria-labelledby"]}
              aria-describedby={control["aria-describedby"]}
              aria-invalid={control["aria-invalid"]}
              aria-required={merged.required ? "true" : undefined}
              aria-readonly={merged.readOnly ? "true" : undefined}
              class="culmen-select"
              data-size={merged.size}
              disabled={merged.disabled}
              onKeyDown={(event) => {
                callHandler(merged.onKeyDown, event);
                ignoreHeldEnter(event);
                if (event.defaultPrevented || event.key !== "ArrowDown") return;
                event.preventDefault();
                open();
              }}
            >
              <span class="culmen-select__value" data-placeholder={isEmpty() ? "" : undefined}>
                {isEmpty()
                  ? (merged.placeholder ?? "")
                  : describeChosen(names(), t, locale(), merged.readOnly)}
              </span>
            </PopoverTrigger>
            <Show when={merged.clearable && !isEmpty() && !merged.readOnly && !merged.disabled}>
              <button
                class="culmen-select__clear"
                type="button"
                aria-label={t("treeSelect.clear")}
                onClick={(event) => {
                  if (change(merged.multiple ? [] : null, changeFrom("clear-press", event)))
                    trigger.focus();
                }}
              />
            </Show>
            <Show when={merged.required && !merged.readOnly}>
              <input
                class="culmen-tree-select__required"
                type="text"
                tabindex="-1"
                autocomplete="off"
                aria-hidden="true"
                required
                value={chosenValues(held()).join()}
                disabled={merged.disabled}
                onFocus={() => trigger.focus()}
              />
            </Show>
            <Show when={merged.name}>
              {(name) => (
                <For
                  each={merged.multiple ? chosenValues(held()) : [chosenValues(held())[0] ?? ""]}
                >
                  {(value) => (
                    <input type="hidden" name={name()} value={value} disabled={merged.disabled} />
                  )}
                </For>
              )}
            </Show>
          </div>
          <Popover.Content
            ref={(element: HTMLDivElement) => {
              popup = element;
              element.addEventListener("keydown", ignoreHeldEnter, true);
            }}
            class="culmen-tree-select__content"
            align="start"
            sideOffset={4}
            aria-labelledby={control["aria-labelledby"]}
            initialFocus={() => firstChosenRow(popup)}
          >
            <Show
              when={items().length > 0}
              fallback={<p class="culmen-tree-select__empty">{t("treeSelect.empty")}</p>}
            >
              <Show
                when={merged.multiple}
                fallback={
                  <Tree.Root
                    items={items() as TreeSelectItemData[]}
                    defaultExpanded={openBranches()}
                    onExpandedChange={keepExpanded}
                    aria-labelledby={control["aria-labelledby"]}
                    expandOnPress={false}
                    value={chosenValues(held())[0] ?? null}
                    onValueChange={pick}
                    onAction={(value) => {
                      if (value === held()) setOpen(false);
                    }}
                  />
                }
              >
                <Tree.Root
                  items={items() as TreeSelectItemData[]}
                  defaultExpanded={openBranches()}
                  onExpandedChange={keepExpanded}
                  aria-labelledby={control["aria-labelledby"]}
                  mode="none"
                  checkable
                  controller={tree}
                  checked={[...chosenValues(held())]}
                  onCheckedChange={(next, details) =>
                    change(choices().withUnknown(held(), next), details)
                  }
                  onAction={(value, { event }) => {
                    if (!choices().isBranch(value))
                      tree.setChecked(choices().toggle(held(), value), {
                        reason: "item-press",
                        ...(event && { event }),
                      });
                  }}
                />
              </Show>
            </Show>
          </Popover.Content>
        </Popover.Root>
      )}
    </Field>
  );
}
