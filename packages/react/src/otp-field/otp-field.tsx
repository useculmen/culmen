"use client";

import { attributeChange } from "@culmen/core";
import { OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot } from "@ui-sdk/react/otp-input";
import { Fragment, useLayoutEffect, useMemo, useRef } from "react";
import { Field } from "../field/field.tsx";
import { useFormReset } from "../form-reset.ts";
import { mergeRefs } from "../refs.ts";
import type { OtpFieldProps } from "./types.ts";

const usualCode = 6;
const longestCode = 32;

const slotGroups = (length: number, size: number) =>
  Array.from({ length: Math.ceil(length / size) }, (_group, group) =>
    Array.from(
      { length: Math.min(size, length - group * size) },
      (_slot, slot) => group * size + slot,
    ),
  );

export function OtpField({
  size = "md",
  required = false,
  disabled = false,
  invalid = false,
  label,
  description,
  error,
  className,
  length: wantedLength = usualCode,
  groupSize = 3,
  value,
  defaultValue = "",
  onValueChange,
  onComplete,
  ref,
  ...rest
}: OtpFieldProps) {
  const length = Math.min(Math.max(1, Math.trunc(wantedLength) || usualCode), longestCode);
  const root = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const input = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    input.current = root.current!.querySelector("input");
  }, []);
  useFormReset(input, () => {
    if (value !== undefined) input.current!.value = value;
  });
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
        <OTPInput
          {...rest}
          {...(value === undefined ? { defaultValue } : { value })}
          {...control}
          ref={attach}
          className="culmen-otp-field"
          data-size={size}
          maxLength={length}
          onValueChange={(next, details) => {
            onValueChange?.(next, attributeChange(details));
            if (!details.canceled && next.length === length) onComplete?.(next);
          }}
        >
          {slotGroups(length, Math.max(1, Math.trunc(groupSize) || 3)).map((slots) => (
            <Fragment key={slots[0]}>
              {slots[0] !== 0 && <OTPInputSeparator className="culmen-otp-field__separator" />}
              <OTPInputGroup className="culmen-otp-field__group">
                {slots.map((slot) => (
                  <OTPInputSlot key={slot} className="culmen-otp-field__slot" index={slot} />
                ))}
              </OTPInputGroup>
            </Fragment>
          ))}
        </OTPInput>
      )}
    </Field>
  );
}
