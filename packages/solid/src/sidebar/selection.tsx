import { createContext, createEffect, createMemo, flush, omit, Show, useContext } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { ChangeDetails } from "@culmen/core";
import { callHandler, changeFrom } from "../change.ts";

export interface SidebarSelectionProps {
  active: boolean;
  value: readonly string[];
  onValueChange: (value: string[], details: ChangeDetails) => void;
  children?: JSX.Element;
}

interface SelectionState {
  active: () => boolean;
  has: (id: string) => boolean;
  toggle: (input: HTMLInputElement, event: MouseEvent, isRange: boolean) => void;
}

const SelectionContext = createContext<SelectionState | null>(null);

export function Selection(props: SidebarSelectionProps) {
  const chosen = createMemo(() => new Set(props.value));
  let last: string | undefined;
  createEffect(
    () => props.active,
    () => {
      last = undefined;
    },
  );
  const toggle = (input: HTMLInputElement, event: MouseEvent, isRange: boolean) => {
    const { checked } = input;
    const rows = [
      ...(input
        .closest(".culmen-sidebar")
        ?.querySelectorAll<HTMLInputElement>(".culmen-sidebar__select") ?? []),
    ].map((row) => row.value);
    const at = rows.indexOf(input.value);
    const from = isRange && last !== undefined ? rows.indexOf(last) : at;
    const changed = rows.slice(Math.min(at, from === -1 ? at : from), Math.max(at, from) + 1);
    const next = new Set(chosen());
    for (const id of changed) {
      if (checked) next.add(id);
      else next.delete(id);
    }
    const details = changeFrom("item-press", event);
    props.onValueChange([...next], details);
    if (!details.canceled) last = input.value;
  };
  return (
    <SelectionContext value={{ active: () => props.active, has: (id) => chosen().has(id), toggle }}>
      {props.children}
    </SelectionContext>
  );
}

export interface SidebarSelectProps extends Omit<
  JSX.InputHTMLAttributes<HTMLInputElement>,
  "type" | "value" | "checked" | "children"
> {
  "aria-label": string;
  value: string;
}

export function Select(props: SidebarSelectProps) {
  const selection = useContext(SelectionContext);
  const rest = omit(props, "class", "value", "onClick", "onKeyDown");
  let hasShift = false;
  return (
    <Show when={selection?.active()}>
      <input
        {...rest}
        class={["culmen-sidebar__select", props.class]}
        type="checkbox"
        value={props.value}
        checked={selection!.has(props.value)}
        onKeyDown={(event) => {
          callHandler(props.onKeyDown, event);
          hasShift = event.shiftKey;
        }}
        onClick={(event) => {
          callHandler(props.onClick, event);
          const input = event.currentTarget;
          selection!.toggle(input, event, event.shiftKey || (event.detail === 0 && hasShift));
          flush();
          setTimeout(() => {
            input.checked = selection!.has(props.value);
          });
        }}
      />
    </Show>
  );
}
