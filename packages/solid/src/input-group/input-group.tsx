import { children, createUniqueId, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/input-group";
import { Field } from "../field/field.tsx";
import { createTextChange, textChangeKeys } from "../change.ts";

type InputGroupSpecProps = SpecProps<typeof spec>;

export type InputGroupSize = NonNullable<InputGroupSpecProps["size"]>;

export interface InputGroupProps
  extends
    InputGroupSpecProps,
    Omit<JSX.InputHTMLAttributes<HTMLInputElement>, keyof InputGroupSpecProps | "children"> {
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  start?: JSX.Element;
  end?: JSX.Element;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, details: ChangeDetails) => void;
}

export function InputGroup(props: InputGroupProps) {
  const merged = merge(
    { size: "md", required: false, disabled: false, invalid: false } as const,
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
    "start",
    "end",
    ...textChangeKeys,
  );
  const id = createUniqueId();
  const start = children(() => merged.start);
  const end = children(() => merged.end);
  const text = createTextChange(merged);
  let input!: HTMLInputElement;
  return (
    <Field
      class={merged.class}
      label={merged.label}
      description={merged.description}
      error={merged.error}
      required={merged.required}
      disabled={merged.disabled}
      invalid={merged.invalid}
    >
      {(control) => (
        <div
          class="culmen-input-group"
          data-size={merged.size}
          onPointerDown={(event) => {
            const target = event.target as Element;
            if (target === input || target.closest("button, a, input, select, textarea")) return;
            event.preventDefault();
            input.focus();
          }}
        >
          <Show when={start() !== undefined}>
            <span class="culmen-input-group__addon" id={`${id}-start`} data-position="start">
              {start()}
            </span>
          </Show>
          <input
            {...rest}
            {...control}
            ref={input}
            class="culmen-input-group__input"
            aria-describedby={
              [
                start() === undefined ? [] : `${id}-start`,
                end() === undefined ? [] : `${id}-end`,
                control["aria-describedby"] ?? [],
              ]
                .flat()
                .join(" ") || undefined
            }
            value={merged.value ?? merged.defaultValue ?? ""}
            onBeforeInput={text.onBeforeInput}
            onInput={text.onInput}
          />
          <Show when={end() !== undefined}>
            <span class="culmen-input-group__addon" id={`${id}-end`} data-position="end">
              {end()}
            </span>
          </Show>
        </div>
      )}
    </Field>
  );
}
