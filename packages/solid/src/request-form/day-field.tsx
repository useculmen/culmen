import { createSignal, onSettled, Show } from "solid-js";
import type { DatePicker, DatePickerProps } from "../date-picker/date-picker.tsx";
import { TextField } from "../text-field/text-field.tsx";

type DayFieldProps = Pick<
  DatePickerProps,
  "label" | "description" | "error" | "required" | "disabled" | "invalid"
> & { name: string; defaultValue: string };

export function DayField(props: DayFieldProps) {
  const [picker, setPicker] = createSignal<{ Picker: typeof DatePicker; start: string }>();
  let input: HTMLInputElement | undefined;
  onSettled(() => {
    void import("../date-picker/date-picker.tsx").then(({ DatePicker: Picker }) => {
      const change = () => {
        if (!input) return;
        if (input === document.activeElement || input.validity.badInput)
          input.addEventListener("blur", change, { once: true });
        else setPicker({ Picker, start: input.value });
      };
      change();
    }, reportError);
  });
  return (
    <Show
      when={picker()}
      keyed
      fallback={
        <TextField
          {...props}
          type="date"
          ref={(element: HTMLInputElement) => {
            input = element;
          }}
        />
      }
    >
      {({ Picker, start }) => <Picker {...props} defaultValue={start || null} />}
    </Show>
  );
}
