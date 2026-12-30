import { children, createEffect, createUniqueId, For, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { announce, fieldListMessages, type SpecProps } from "@culmen/core";
import { isFocusLost, rowResult, rowStep, rowTarget, type RowRequest } from "@culmen/core/controls";
import type spec from "@culmen/core/specs/field-list";
import { addIcon, moreHorizontalIcon } from "@culmen/icons";
import { Button } from "../button/button.tsx";
import { ignoreHeldEnter } from "../held-enter.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { createLazyMenu } from "../lazy-menu.ts";
import { useMessages } from "../locale/locale.tsx";
import type { MenuAction } from "../menu/action-menu.tsx";

type FieldListSpecProps = SpecProps<typeof spec>;

export interface FieldListProps
  extends
    FieldListSpecProps,
    Omit<JSX.FieldsetHTMLAttributes<HTMLFieldSetElement>, keyof FieldListSpecProps | "children"> {
  label: string;
  description?: JSX.Element;
  error?: string | undefined;
  rows: readonly string[];
  rowLabel: (index: number) => string;
  addLabel: string;
  min?: number;
  max?: number;
  onAdd: () => void;
  onRemove: (id: string) => void;
  onMove: (id: string, to: number) => void;
  children: (id: string, index: () => number) => JSX.Element;
}

interface RowMenuProps {
  label: string;
  items: readonly MenuAction[];
}

function RowMenu(props: RowMenuProps) {
  const menu = createLazyMenu(() => import("../menu/action-list.tsx"));
  let button!: HTMLButtonElement;
  return (
    <>
      <IconButton
        {...menu.trigger}
        ref={(element: HTMLButtonElement) => {
          button = element;
        }}
        class="culmen-field-list__menu"
        icon={moreHorizontalIcon}
        size="sm"
        tooltip={false}
        aria-label={props.label}
        aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
        onKeyDown={(event) => {
          if (!event.altKey) menu.trigger.onKeyDown(event);
        }}
      />
      <Show when={menu.loaded()} keyed>
        {({ ActionList }) => (
          <ActionList
            anchor={button}
            label={props.label}
            items={props.items}
            open={menu.open()}
            onClose={menu.close}
            align="end"
          />
        )}
      </Show>
    </>
  );
}

export function FieldList(props: FieldListProps) {
  const { t } = useMessages(fieldListMessages);
  const merged = merge({ disabled: false, min: 0, max: Infinity } as const, props);
  const rest = omit(
    merged,
    "disabled",
    "label",
    "description",
    "error",
    "rows",
    "rowLabel",
    "addLabel",
    "min",
    "max",
    "onAdd",
    "onRemove",
    "onMove",
    "children",
    "class",
    "ref",
  );
  const id = createUniqueId();
  const description = children(() => merged.description);
  const describedBy = () =>
    [
      description() === undefined ? [] : `${id}-description`,
      merged.error ? `${id}-error` : [],
      merged["aria-describedby"] || [],
    ]
      .flat()
      .join(" ") || undefined;
  let root!: HTMLFieldSetElement;
  let request: RowRequest | undefined;

  const ask = (next: Omit<RowRequest, "before">) => {
    request = { ...next, before: [...merged.rows] };
  };
  const remove = (row: string, at: number, from: Element) => {
    ask({ does: "remove", id: row, label: merged.rowLabel(at), from });
    merged.onRemove(row);
  };
  const move = (row: string, at: number, by: -1 | 1, from: Element) => {
    const to = at + by;
    if (to < 0 || to >= merged.rows.length) return;
    ask({ does: "move", id: row, label: merged.rowLabel(at), from });
    merged.onMove(row, to);
  };

  createEffect(
    () => {
      const rows = [...merged.rows];
      const asked = request;
      const result = asked && rowResult(asked, rows);
      if (!result) return undefined;
      const { does, at } = result;
      const row = result.label ?? merged.rowLabel(at);
      const text =
        does === "add"
          ? t("fieldList.added", { row })
          : does === "remove"
            ? t("fieldList.removed", { row })
            : t("fieldList.moved", { row, place: at + 1, count: rows.length });
      return { asked, result, text };
    },
    (done) => {
      if (!done || request !== done.asked) return;
      request = undefined;
      const { asked, result, text } = done;
      const { does } = result;
      announce(text, { level: "quiet", topic: root, from: root });
      if (!isFocusLost() && (does === "move" || document.activeElement !== asked.from)) return;
      const target = does === "move" ? asked.from : rowTarget(root, result);
      if (target instanceof HTMLElement) target.focus();
    },
  );

  return (
    <fieldset
      {...rest}
      ref={[
        merged.ref,
        (element: HTMLFieldSetElement) => {
          root = element;
        },
      ]}
      class={["culmen-field-list", merged.class]}
      aria-labelledby={`${id}-label`}
      aria-describedby={describedBy()}
      disabled={merged.disabled}
      data-disabled={merged.disabled ? "" : undefined}
    >
      <legend class="culmen-field-list__label" id={`${id}-label`}>
        {merged.label}
      </legend>
      <Show when={description() !== undefined}>
        <p class="culmen-field-list__description" id={`${id}-description`}>
          {description()}
        </p>
      </Show>
      <div class="culmen-field-list__rows">
        <For each={merged.rows}>
          {(row, index) => {
            const nameId = createUniqueId();
            return (
              <div
                class="culmen-field-list__row"
                role="group"
                aria-labelledby={nameId}
                onKeyDown={(event) => {
                  if (event.target instanceof HTMLInputElement) ignoreHeldEnter(event);
                  const by = rowStep(event);
                  if (!by) return;
                  event.preventDefault();
                  move(row, index(), by, event.target as Element);
                }}
              >
                <div class="culmen-field-list__header">
                  <span class="culmen-field-list__name" id={nameId}>
                    {merged.rowLabel(index())}
                  </span>
                  <Show when={merged.rows.length > 1 || merged.rows.length > merged.min}>
                    <RowMenu
                      label={t("fieldList.actions", { row: merged.rowLabel(index()) })}
                      items={[
                        {
                          id: "up",
                          label: t("fieldList.moveUp"),
                          disabled: index() === 0,
                          onSelect: (_, button) => move(row, index(), -1, button),
                        },
                        {
                          id: "down",
                          label: t("fieldList.moveDown"),
                          disabled: index() === merged.rows.length - 1,
                          onSelect: (_, button) => move(row, index(), 1, button),
                        },
                        {
                          id: "remove",
                          label: t("fieldList.remove"),
                          disabled: merged.rows.length <= merged.min,
                          onSelect: (_, button) => remove(row, index(), button),
                        },
                      ]}
                    />
                  </Show>
                </div>
                <div class="culmen-field-list__fields">{merged.children(row, index)}</div>
              </div>
            );
          }}
        </For>
      </div>
      <Button
        class="culmen-field-list__add"
        variant="outline"
        size="sm"
        startIcon={addIcon}
        disabled={merged.rows.length >= merged.max}
        onKeyDown={ignoreHeldEnter}
        onClick={(event) => {
          ask({ does: "add", from: event.currentTarget });
          merged.onAdd();
        }}
      >
        {merged.addLabel}
      </Button>
      <Show when={merged.error}>
        <p class="culmen-field-list__error" id={`${id}-error`}>
          {merged.error}
        </p>
      </Show>
    </fieldset>
  );
}
