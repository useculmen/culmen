import type { ChangeDetails } from "@culmen/core";
import { changeFrom, createTextRestore, type TextControl } from "@culmen/core/controls";
import { useMemo, useRef, useState, type InputEvent, type Ref, type RefObject } from "react";
import { mergeRefs } from "./refs.ts";

type TextRestore = ReturnType<typeof createTextRestore>;

export const rememberText = (text: TextRestore) => (control: TextControl | null) => {
  if (!control) return;
  const remember = () => text.remember(control);
  control.addEventListener("beforeinput", remember);
  return () => control.removeEventListener("beforeinput", remember);
};

interface TextChangeProps<Control extends TextControl> {
  value: string | undefined;
  defaultValue: string | undefined;
  onValueChange: ((value: string, details: ChangeDetails) => void) | undefined;
  onInput: ((event: InputEvent<Control>) => void) | undefined;
  ref: Ref<Control> | undefined;
  own?: RefObject<Control | null>;
}

export function useTextChange<Control extends TextControl>({
  value,
  defaultValue,
  onValueChange,
  onInput,
  ref,
  own,
}: TextChangeProps<Control>) {
  const [text] = useState(createTextRestore);
  const last = useRef<string>(undefined);
  return {
    ref: useMemo(() => mergeRefs<Control>(ref, own, rememberText(text)), [ref, own, text]),
    onInput: (event: InputEvent<Control>) => {
      const control = event.currentTarget;
      const details = changeFrom("input-change", event.nativeEvent);
      onValueChange?.(control.value, details);
      if (details.canceled) text.restore(control, value ?? last.current ?? defaultValue ?? "");
      text.forget();
      last.current = control.value;
      onInput?.(event);
    },
  };
}
