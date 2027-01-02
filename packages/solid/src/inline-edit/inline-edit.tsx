import { isComposingKey } from "@culmen/core/controls";
import { createEffect, createSignal, createUniqueId, merge, omit, onCleanup, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { inlineEditMessages, type ChangeDetails, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/inline-edit";
import { editIcon } from "@culmen/icons";
import { changeFrom } from "../change.ts";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createNotice } from "../speaker.ts";

type InlineEditSpecProps = SpecProps<typeof spec>;

export interface InlineEditProps
  extends
    InlineEditSpecProps,
    Omit<JSX.HTMLAttributes<HTMLSpanElement>, keyof InlineEditSpecProps | "children"> {
  label: string;
  placeholder?: string;
  required?: boolean;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, details: ChangeDetails) => void;
  validate?: (value: string) => string | undefined;
  editing?: boolean;
  defaultEditing?: boolean;
  onEditingChange?: (editing: boolean, details: ChangeDetails) => void;
}

type FieldEvent = Event & { currentTarget: HTMLInputElement };

export function InlineEdit(props: InlineEditProps) {
  const { t } = useMessages(inlineEditMessages);
  const merged = merge({ disabled: false, required: false, placeholder: "" } as const, props);
  const rest = omit(
    merged,
    "disabled",
    "label",
    "placeholder",
    "required",
    "value",
    "defaultValue",
    "onValueChange",
    "validate",
    "editing",
    "defaultEditing",
    "onEditingChange",
    "class",
  );
  const id = createUniqueId();
  const [saved, setSaved] = createSignal(() => merged.defaultValue ?? "");
  const [open, setOpen] = createSignal(() => merged.defaultEditing ?? false);
  const [problem, setProblem] = createSignal<string>();
  const value = () => merged.value ?? saved();
  const editing = () => !merged.disabled && (merged.editing ?? open());
  let button: HTMLButtonElement | undefined;
  let input: HTMLInputElement | undefined;
  let busy = false;
  let removed = false;
  let returnFocus = false;
  let before: string | undefined;

  createEffect(
    () => ({ now: editing(), hadFocus: input !== undefined && document.activeElement === input }),
    ({ now, hadFocus }) => {
      if (now) {
        before = undefined;
        input?.focus();
        input?.select();
      } else {
        setProblem(undefined);
        if (returnFocus || hadFocus) button?.focus();
      }
      returnFocus = false;
    },
  );

  onCleanup(() => {
    removed = true;
  });

  const setEditing = (next: boolean, reason: string, event: Event) => {
    const details = changeFrom(reason, event);
    merged.onEditingChange?.(next, details);
    if (!details.canceled) setOpen(next);
  };

  const save = (reason: string, event: FieldEvent) => {
    const text = event.currentTarget.value.trim();
    const changed = text !== value().trim() && text !== before?.trim();
    const wrong =
      merged.required && text === ""
        ? t("inlineEdit.required", { label: merged.label })
        : changed
          ? merged.validate?.(text)
          : undefined;
    setProblem(wrong);
    if (wrong !== undefined) return;
    before = undefined;
    if (changed) {
      const details = changeFrom(reason, event);
      merged.onValueChange?.(text, details);
      if (!details.canceled) setSaved(text);
    }
    setEditing(false, reason, event);
  };

  const onKeyDown = (event: KeyboardEvent & { currentTarget: HTMLInputElement }) => {
    if (isComposingKey(event)) return;
    if (event.key !== "Enter" && event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    busy = true;
    returnFocus = true;
    if (event.key === "Enter") save("enter-key", event);
    else setEditing(false, "escape-key", event);
    busy = false;
  };

  const onBlur = (event: FocusEvent & { currentTarget: HTMLInputElement }) => {
    if (busy || removed || !editing() || document.activeElement === event.currentTarget) return;
    save("focus-out", event);
  };

  return (
    <span
      {...rest}
      class={["culmen-inline-edit", merged.class]}
      data-disabled={merged.disabled ? "" : undefined}
      data-empty={value() === "" ? "" : undefined}
    >
      <Show
        when={editing()}
        fallback={
          <>
            <button
              ref={button}
              class="culmen-inline-edit__value"
              type="button"
              aria-describedby={`${id}-hint`}
              disabled={merged.disabled}
              onClick={(event) => setEditing(true, "trigger-press", event)}
            >
              <span class="culmen-inline-edit__text">
                {value() || merged.placeholder || t("inlineEdit.edit", { label: merged.label })}
              </span>
              <Icon icon={editIcon} size="sm" class="culmen-inline-edit__icon" decorative />
            </button>
            <span class="culmen-inline-edit__hint" id={`${id}-hint`} hidden>
              {t("inlineEdit.edit", { label: merged.label })}
            </span>
          </>
        }
      >
        <input
          ref={input}
          class="culmen-inline-edit__input"
          type="text"
          defaultValue={value()}
          placeholder={merged.placeholder}
          aria-label={merged.label}
          aria-required={merged.required ? "true" : undefined}
          aria-invalid={problem() === undefined ? undefined : "true"}
          aria-describedby={problem() === undefined ? undefined : `${id}-error`}
          onKeyDown={onKeyDown}
          onInput={() => {
            before ??= value();
          }}
          onChange={(event) => {
            if (!event.isTrusted) save("input-change", event);
          }}
          onBlur={onBlur}
        />
        <Show when={problem()}>
          {(text) => (
            <span
              class="culmen-inline-edit__error"
              id={`${id}-error`}
              role="status"
              ref={createNotice()}
            >
              {text()}
            </span>
          )}
        </Show>
      </Show>
    </span>
  );
}
