import { createEffect, createSignal, flush, type Accessor } from "solid-js";
import type { JSX } from "@solidjs/web";
import { createDatePickerController, type DatePickerController } from "@ui-sdk/solid/date-picker";
import { datePickerMessages } from "@culmen/core";
import { createDateReset, watchDateProblem } from "@culmen/core/controls";
import { useMessages } from "../locale/locale.tsx";

export interface DateProblem {
  controller: DatePickerController;
  isResetting: () => boolean;
  isUnlimited: Accessor<boolean>;
  isFound: Accessor<boolean>;
  watch: (root: HTMLElement) => void;
  error: () => JSX.Element;
}

export function createDateProblem(
  given: () => JSX.Element,
  restingValue: () => string | readonly [string, string] | null,
): DateProblem {
  const { t } = useMessages(datePickerMessages);
  const [isUnlimited, setIsUnlimited] = createSignal(false);
  const {
    controller,
    isQuiet,
    watch: watchReset,
  } = createDateReset(createDatePickerController(), (run) => {
    setIsUnlimited(true);
    flush();
    run();
    setIsUnlimited(false);
  });
  const [root, watch] = createSignal<HTMLElement>();
  const [isFound, setIsFound] = createSignal(false);
  createEffect(root, (element) => element && watchDateProblem(element, setIsFound));
  createEffect(root, (element) => element && watchReset(element, restingValue));
  return {
    controller,
    isResetting: isQuiet,
    isUnlimited,
    isFound,
    watch,
    error: () => given() ?? (isFound() ? t("datePicker.invalid") : undefined),
  };
}
