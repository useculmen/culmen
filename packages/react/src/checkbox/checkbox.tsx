"use client";

import { changeFrom } from "@culmen/core/controls";
import { useId, useLayoutEffect, useMemo, useRef } from "react";
import { classes } from "../classes.ts";
import { useFormReset } from "../form-reset.ts";
import { present } from "../present.ts";
import { mergeRefs } from "../refs.ts";
import type { CheckboxProps } from "./types.ts";

export function Checkbox({
  card = false,
  invalid = false,
  indeterminate = false,
  ref,
  onCheckedChange,
  onChange,
  className,
  description,
  children,
  ...rest
}: CheckboxProps) {
  const id = useId();
  const hasDescription = present(description);
  const own = useRef<HTMLInputElement>(null);
  const attach = useMemo(() => mergeRefs(own, ref), [ref]);
  useLayoutEffect(() => {
    own.current!.indeterminate = indeterminate;
  }, [indeterminate]);
  useFormReset(own, () => {
    const box = own.current!;
    box.checked = rest.checked ?? box.checked;
  });
  return (
    <label
      className={classes("culmen-checkbox", className)}
      data-card={card ? "" : undefined}
      data-disabled={rest.disabled ? "" : undefined}
      data-invalid={invalid ? "" : undefined}
    >
      <input
        {...rest}
        ref={attach}
        type="checkbox"
        className="culmen-checkbox__input"
        {...(hasDescription
          ? { "aria-labelledby": `${id}-label`, "aria-describedby": `${id}-description` }
          : {})}
        aria-invalid={invalid ? "true" : undefined}
        onChange={(event) => {
          const input = event.currentTarget;
          const next = input.checked;
          const details = changeFrom("press", event.nativeEvent);
          onCheckedChange?.(next, details);
          input.indeterminate = indeterminate;
          if (details.canceled) input.checked = !next;
          onChange?.(event);
        }}
      />
      <span className="culmen-checkbox__label" id={hasDescription ? `${id}-label` : undefined}>
        {children}
      </span>
      {hasDescription && (
        <span className="culmen-checkbox__description" id={`${id}-description`}>
          {description}
        </span>
      )}
    </label>
  );
}
