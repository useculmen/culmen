"use client";

import { useEffect, useRef, useState } from "react";
import type { DatePicker } from "../date-picker/index.ts";
import type { DatePickerProps } from "../date-picker/types.ts";
import { TextField } from "../text-field/text-field.tsx";

const loadPicker = () => import("../date-picker/date-picker.tsx");

type DayFieldProps = Pick<
  DatePickerProps,
  "label" | "description" | "error" | "required" | "disabled" | "invalid"
> & { name: string; defaultValue: string };

export function DayField({ defaultValue, ...shared }: DayFieldProps) {
  const [picker, setPicker] = useState<{ Picker: typeof DatePicker; start: string }>();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let isShown = true;
    loadPicker().then(({ DatePicker: Picker }) => {
      const element = input.current;
      if (!isShown || !element) return;
      const change = () => {
        if (element === document.activeElement || element.validity.badInput)
          element.addEventListener("blur", change, { once: true });
        else setPicker({ Picker, start: element.value });
      };
      change();
    }, reportError);
    return () => {
      isShown = false;
    };
  }, []);
  if (picker) return <picker.Picker {...shared} defaultValue={picker.start || null} />;
  return <TextField {...shared} type="date" defaultValue={defaultValue} ref={input} />;
}
