"use client";

import type { ChangeDetails } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { createContext, use, useLayoutEffect, useMemo, useRef, useState } from "react";
import { classes } from "../classes.ts";
import type { SidebarSelectionProps, SidebarSelectProps } from "./types.ts";

interface SelectionState {
  active: boolean;
  chosen: ReadonlySet<string>;
  toggle: (input: HTMLInputElement, details: ChangeDetails, isRange: boolean) => void;
}

const SelectionContext = createContext<SelectionState | null>(null);

interface Choice extends Pick<SidebarSelectionProps, "onValueChange"> {
  chosen: ReadonlySet<string>;
}

function createSelection() {
  let current: Choice = { chosen: new Set(), onValueChange: () => {} };
  let last: string | undefined;
  const toggle: SelectionState["toggle"] = (input, details, isRange) => {
    const list = input.closest(".culmen-sidebar");
    const rows = [
      ...(list?.querySelectorAll<HTMLInputElement>(".culmen-sidebar__select") ?? []),
    ].map((row) => row.value);
    const at = rows.indexOf(input.value);
    const from = isRange && last !== undefined ? rows.indexOf(last) : at;
    const changed = rows.slice(Math.min(at, from === -1 ? at : from), Math.max(at, from) + 1);
    const next = new Set(current.chosen);
    for (const id of changed) {
      if (input.checked) next.add(id);
      else next.delete(id);
    }
    current.onValueChange([...next], details);
    if (!details.canceled) last = input.value;
  };
  return {
    toggle,
    forget: () => {
      last = undefined;
    },
    follow: (next: Choice) => {
      current = next;
    },
  };
}

export function Selection({ active, value, onValueChange, children }: SidebarSelectionProps) {
  const chosen = useMemo(() => new Set(value), [value]);
  const [{ follow, forget, toggle }] = useState(createSelection);
  useLayoutEffect(() => follow({ chosen, onValueChange }));
  useLayoutEffect(() => {
    if (active) forget();
  }, [active, forget]);
  const state = useMemo(() => ({ active, chosen, toggle }), [active, chosen, toggle]);
  return <SelectionContext value={state}>{children}</SelectionContext>;
}

export function Select({ className, onChange, onKeyDown, ...rest }: SidebarSelectProps) {
  const selection = use(SelectionContext);
  const hasShift = useRef(false);
  if (!selection?.active) return null;
  return (
    <input
      {...rest}
      className={classes("culmen-sidebar__select", className)}
      type="checkbox"
      checked={selection.chosen.has(rest.value)}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        hasShift.current = event.shiftKey;
      }}
      onChange={(event) => {
        onChange?.(event);
        const press = event.nativeEvent as MouseEvent;
        selection.toggle(
          event.currentTarget,
          changeFrom("item-press", press),
          press.shiftKey || (press.detail === 0 && hasShift.current),
        );
      }}
    />
  );
}
