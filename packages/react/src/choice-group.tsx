"use client";

import { useId, type ComponentPropsWithRef, type ReactNode } from "react";
import { classes } from "./classes.ts";
import type { FieldText } from "./field/types.ts";
import { present } from "./present.ts";

export interface ChoiceItem {
  value: string;
  label: string;
  description?: string | undefined;
  disabled?: boolean;
}

export type ChoiceItems = readonly (string | ChoiceItem)[];

export interface ChoiceGroupProps
  extends FieldText, Omit<ComponentPropsWithRef<"fieldset">, "children" | "disabled"> {
  block: string;
  orientation: string;
  card: boolean;
  required: boolean;
  disabled: boolean;
  invalid: boolean;
  children: ReactNode;
}

export const choiceItems = (items: ChoiceItems) =>
  items.map((item): ChoiceItem => (typeof item === "string" ? { value: item, label: item } : item));

export function ChoiceGroup({
  block,
  orientation,
  card,
  required,
  disabled,
  invalid,
  label,
  description,
  error,
  className,
  children,
  ...rest
}: ChoiceGroupProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const descriptionId = present(description) ? `${id}-description` : undefined;
  const errorId = present(error) ? `${id}-error` : undefined;
  return (
    <fieldset
      {...rest}
      className={classes(block, className)}
      aria-labelledby={labelId}
      aria-describedby={classes(descriptionId, errorId, rest["aria-describedby"]) || undefined}
      disabled={disabled}
      data-orientation={orientation}
      data-card={card ? "" : undefined}
      data-required={required ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      data-invalid={invalid ? "" : undefined}
    >
      <legend className={`${block}__label`} id={labelId}>
        {label}
      </legend>
      {descriptionId && (
        <p className={`${block}__description`} id={descriptionId}>
          {description}
        </p>
      )}
      <div className={`${block}__items`}>{children}</div>
      {errorId && (
        <p className={`${block}__error`} id={errorId}>
          {error}
        </p>
      )}
    </fieldset>
  );
}
