"use client";

import { changeFrom } from "@culmen/core/controls";
import { useMemo, useRef } from "react";
import { classes } from "../classes.ts";
import { useFormReset } from "../form-reset.ts";
import { mergeRefs } from "../refs.ts";
import type { SwitchProps } from "./types.ts";

export function Switch({
  invalid = false,
  onCheckedChange,
  onChange,
  className,
  children,
  ref,
  ...rest
}: SwitchProps) {
  const own = useRef<HTMLInputElement>(null);
  const attach = useMemo(() => mergeRefs(own, ref), [ref]);
  useFormReset(own, () => {
    const box = own.current!;
    box.checked = rest.checked ?? box.checked;
  });
  return (
    <label
      className={classes("culmen-switch", className)}
      data-disabled={rest.disabled ? "" : undefined}
      data-invalid={invalid ? "" : undefined}
    >
      <input
        {...rest}
        ref={attach}
        type="checkbox"
        role="switch"
        className="culmen-switch__input"
        aria-invalid={invalid ? "true" : undefined}
        onChange={(event) => {
          const input = event.currentTarget;
          const next = input.checked;
          const details = changeFrom("press", event.nativeEvent);
          onCheckedChange?.(next, details);
          if (details.canceled) input.checked = !next;
          onChange?.(event);
        }}
      />
      <span className="culmen-switch__label">{children}</span>
    </label>
  );
}
