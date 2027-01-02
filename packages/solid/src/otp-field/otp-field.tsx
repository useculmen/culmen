import { For, merge, omit, Show, type ComponentProps } from "solid-js";
import type { JSX } from "@solidjs/web";
import { OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot } from "@ui-sdk/solid/otp-input";
import { attributeChange, type ChangeDetails, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/otp-field";
import { createResetEffect } from "../change.ts";
import { Field } from "../field/field.tsx";

type OtpFieldSpecProps = SpecProps<typeof spec>;

export type OtpFieldSize = NonNullable<OtpFieldSpecProps["size"]>;

export interface OtpFieldProps
  extends
    OtpFieldSpecProps,
    Omit<
      ComponentProps<typeof OTPInput>,
      | keyof OtpFieldSpecProps
      | "class"
      | "render"
      | "children"
      | "maxLength"
      | "value"
      | "defaultValue"
      | "onValueChange"
    > {
  class?: string;
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  length?: number;
  groupSize?: number;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, details: ChangeDetails) => void;
  onComplete?: (value: string) => void;
}

const usualCode = 6;
const longestCode = 32;

export function OtpField(props: OtpFieldProps) {
  const merged = merge(
    {
      size: "md",
      required: false,
      disabled: false,
      invalid: false,
      length: usualCode,
      groupSize: 3,
    } as const,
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
    "length",
    "groupSize",
    "value",
    "defaultValue",
    "onValueChange",
    "onComplete",
  );
  const length = () => Math.min(Math.max(1, Math.trunc(merged.length) || usualCode), longestCode);
  const groups = () => {
    const size = Math.max(1, Math.trunc(merged.groupSize) || 3);
    const count = Math.ceil(length() / size);
    return Array.from({ length: count }, (_group, group) =>
      Array.from(
        { length: Math.min(size, length() - group * size) },
        (_slot, slot) => group * size + slot,
      ),
    );
  };
  let root!: HTMLDivElement;
  const input = () => root.querySelector("input")!;
  createResetEffect(input, () => {
    if (merged.value !== undefined) input().value = merged.value;
  });
  const state = () =>
    merged.value === undefined
      ? { defaultValue: merged.defaultValue ?? "" }
      : { value: merged.value };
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
        <OTPInput
          {...rest}
          {...state()}
          {...control}
          ref={[(element: HTMLDivElement) => (root = element), merged.ref]}
          class="culmen-otp-field"
          data-size={merged.size}
          maxLength={length()}
          onValueChange={(value: string, details: ChangeDetails) => {
            merged.onValueChange?.(value, attributeChange(details));
            if (!details.canceled && value.length === length()) merged.onComplete?.(value);
          }}
        >
          <For each={groups()}>
            {(group, index) => (
              <>
                <Show when={index() > 0}>
                  <OTPInputSeparator class="culmen-otp-field__separator" />
                </Show>
                <OTPInputGroup class="culmen-otp-field__group">
                  <For each={group}>
                    {(slot) => <OTPInputSlot class="culmen-otp-field__slot" index={slot} />}
                  </For>
                </OTPInputGroup>
              </>
            )}
          </For>
        </OTPInput>
      )}
    </Field>
  );
}
