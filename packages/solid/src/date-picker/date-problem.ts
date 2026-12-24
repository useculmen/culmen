import { createEffect, createSignal, type Accessor } from "solid-js";
import type { JSX } from "@solidjs/web";
import { datePickerMessages } from "@culmen/core";
import { watchDateProblem } from "@culmen/core/controls";
import { useMessages } from "../locale/locale.tsx";

export interface DateProblem {
  isFound: Accessor<boolean>;
  watch: (root: HTMLElement) => void;
  error: () => JSX.Element;
}

export function createDateProblem(given: () => JSX.Element): DateProblem {
  const { t } = useMessages(datePickerMessages);
  const [root, watch] = createSignal<HTMLElement>();
  const [isFound, setIsFound] = createSignal(false);
  createEffect(root, (element) => element && watchDateProblem(element, setIsFound));
  return {
    isFound,
    watch,
    error: () => given() ?? (isFound() ? t("datePicker.invalid") : undefined),
  };
}
