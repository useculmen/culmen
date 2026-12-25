"use client";

import { useId, useRef, type PointerEvent, type ReactNode } from "react";
import { classes } from "../classes.ts";
import { Field } from "../field/field.tsx";
import { present } from "../present.ts";
import { useTextChange } from "../text-change.ts";
import type { InputGroupProps } from "./types.ts";

function Addon({ id, position, children }: { id: string; position: string; children: ReactNode }) {
  return (
    <span className="culmen-input-group__addon" id={id} data-position={position}>
      {children}
    </span>
  );
}

export function InputGroup({
  size = "md",
  required = false,
  disabled = false,
  invalid = false,
  label,
  description,
  error,
  className,
  start,
  end,
  value,
  defaultValue,
  onValueChange,
  onInput,
  ref,
  ...rest
}: InputGroupProps) {
  const id = useId();
  const startId = present(start) ? `${id}-start` : undefined;
  const endId = present(end) ? `${id}-end` : undefined;
  const input = useRef<HTMLInputElement>(null);
  const text = useTextChange({ value, defaultValue, onValueChange, onInput, ref, own: input });
  const focusInput = (event: PointerEvent) => {
    const target = event.target as Element;
    if (target.closest("button, a, input, select, textarea")) return;
    event.preventDefault();
    input.current?.focus();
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
        <div className="culmen-input-group" data-size={size} onPointerDown={focusInput}>
          {startId && (
            <Addon id={startId} position="start">
              {start}
            </Addon>
          )}
          <input
            {...rest}
            {...control}
            {...text}
            {...(value === undefined ? { defaultValue } : { value })}
            className="culmen-input-group__input"
            aria-describedby={classes(startId, endId, control["aria-describedby"]) || undefined}
          />
          {endId && (
            <Addon id={endId} position="end">
              {end}
            </Addon>
          )}
        </div>
      )}
    </Field>
  );
}
