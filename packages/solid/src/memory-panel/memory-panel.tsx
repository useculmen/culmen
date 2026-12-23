import { createSignal, createUniqueId, flush, For, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { memoryPanelMessages, type ChangeDetails, type MemoryRow } from "@culmen/core";
import { deleteIcon, editIcon } from "@culmen/icons";
import { Button } from "../button/button.tsx";
import { changeFrom } from "../change.ts";
import { ignoreHeldEnter } from "../held-enter.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { createListFocus } from "../list-focus.ts";
import { useMessages } from "../locale/locale.tsx";
import { Switch } from "../switch/switch.tsx";
import { Editor, type Saving } from "./editor.tsx";

export interface MemoryPanelProps extends Omit<
  JSX.HTMLAttributes<HTMLElement>,
  "title" | "children"
> {
  items: readonly MemoryRow[];
  title?: string;
  remembering?: boolean;
  defaultRemembering?: boolean;
  onRememberingChange?: (remembering: boolean, details: ChangeDetails) => void;
  onAdd?: (text: string, details: ChangeDetails<"add-press">) => Saving;
  onEdit?: (id: string, text: string, details: ChangeDetails<"edit-press">) => Saving;
  onForget?: (id: string, details: ChangeDetails<"forget-press">) => void;
}

export function MemoryPanel(props: MemoryPanelProps) {
  const { t } = useMessages(memoryPanelMessages);
  const rest = omit(
    props,
    "items",
    "title",
    "remembering",
    "defaultRemembering",
    "onRememberingChange",
    "onAdd",
    "onEdit",
    "onForget",
    "class",
  );
  const titleId = createUniqueId();
  const [isAdding, setIsAdding] = createSignal(false);
  let title!: HTMLParagraphElement;
  let list: HTMLUListElement | undefined;
  let addButton: HTMLButtonElement | undefined;

  const keepFocusAfter = createListFocus(() => props.items.map(({ id }) => id), {
    list: () => (list?.isConnected ? list : undefined),
    control: ".culmen-memory-panel__forget, textarea",
    fallback: () => title,
  });

  function Row(row: { item: MemoryRow }) {
    const [isEditing, setIsEditing] = createSignal(false);
    let edit: HTMLButtonElement | undefined;
    const close = (returnsFocus: boolean) => {
      setIsEditing(false);
      flush();
      if (returnsFocus) edit?.focus();
    };
    return (
      <li class="culmen-memory-panel__item">
        <Show
          when={!isEditing()}
          fallback={
            <Editor
              text={row.item.text}
              onClose={close}
              onSave={(text, event) => {
                const details = changeFrom("edit-press", event);
                return { details, saving: props.onEdit?.(row.item.id, text, details) };
              }}
            />
          }
        >
          <p class="culmen-memory-panel__text">{row.item.text}</p>
          <Show when={row.item.source || row.item.time}>
            <p class="culmen-memory-panel__meta">
              {[row.item.source, row.item.time].filter(Boolean).join(" · ")}
            </p>
          </Show>
          <Show when={props.onEdit || props.onForget}>
            <div class="culmen-memory-panel__controls">
              <Show when={props.onEdit}>
                <IconButton
                  ref={edit}
                  class="culmen-memory-panel__edit"
                  icon={editIcon}
                  size="sm"
                  tooltip={t("memoryPanel.edit")}
                  aria-label={t("memoryPanel.editItem", { text: row.item.text })}
                  onClick={() => setIsEditing(true)}
                  onKeyDown={ignoreHeldEnter}
                />
              </Show>
              <Show when={props.onForget}>
                <IconButton
                  class="culmen-memory-panel__forget"
                  onKeyDown={ignoreHeldEnter}
                  icon={deleteIcon}
                  size="sm"
                  tooltip={t("memoryPanel.forget")}
                  aria-label={t("memoryPanel.forgetItem", { text: row.item.text })}
                  onClick={(event) => {
                    if (event.detail > 1) return;
                    const { id } = row.item;
                    const details = changeFrom("forget-press", event);
                    keepFocusAfter(id, details);
                    props.onForget?.(id, details);
                  }}
                />
              </Show>
            </div>
          </Show>
        </Show>
      </li>
    );
  }

  return (
    <section {...rest} class={["culmen-memory-panel", props.class]} aria-labelledby={titleId}>
      <div class="culmen-memory-panel__header">
        <p class="culmen-memory-panel__title" id={titleId} tabindex="-1" ref={title}>
          {props.title ?? t("memoryPanel.label")}
        </p>
        <Show when={props.onAdd && !isAdding()}>
          <Button
            ref={addButton}
            class="culmen-memory-panel__add"
            variant="outline"
            size="sm"
            onClick={() => setIsAdding(true)}
            onKeyDown={ignoreHeldEnter}
          >
            {t("memoryPanel.add")}
          </Button>
        </Show>
      </div>
      <Show when={props.onRememberingChange}>
        <Switch
          class="culmen-memory-panel__remember"
          {...(props.remembering === undefined
            ? { defaultChecked: props.defaultRemembering ?? true }
            : { checked: props.remembering })}
          onCheckedChange={(next, details) => props.onRememberingChange?.(next, details)}
        >
          {t("memoryPanel.remember")}
        </Switch>
      </Show>
      <Show when={isAdding()}>
        <Editor
          text=""
          onClose={(returnsFocus) => {
            setIsAdding(false);
            flush();
            if (returnsFocus) addButton?.focus();
          }}
          onSave={(text, event) => {
            const details = changeFrom("add-press", event);
            return { details, saving: props.onAdd?.(text, details) };
          }}
        />
      </Show>
      <Show
        when={props.items.length > 0}
        fallback={<p class="culmen-memory-panel__empty">{t("memoryPanel.empty")}</p>}
      >
        <ul class="culmen-memory-panel__list" role="list" ref={list}>
          <For each={props.items} keyed={(item) => item.id}>
            {(item) => <Row item={item()} />}
          </For>
        </ul>
      </Show>
    </section>
  );
}
