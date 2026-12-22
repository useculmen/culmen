"use client";

import { changeFrom } from "@culmen/core/controls";
import { useLayoutEffect, useMemo, useRef } from "react";
import { classes } from "../classes.ts";
import { useFormReset } from "../form-reset.ts";
import { mergeRefs } from "../refs.ts";
import type { CheckboxProps } from "./types.ts";

export function Checkbox({
  invalid = false,
  indeterminate = false,
  ref,
  onCheckedChange,
  onChange,
  className,
  children,
  ...rest
}: CheckboxProps) {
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
      data-disabled={rest.disabled ? "" : undefined}
      data-invalid={invalid ? "" : undefined}
    >
      <input
        {...rest}
        ref={attach}
        type="checkbox"
        className="culmen-checkbox__input"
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
      <span className="culmen-checkbox__label">{children}</span>
    </label>
  );
}
