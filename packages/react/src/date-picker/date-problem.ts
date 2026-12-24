import { datePickerMessages } from "@culmen/core";
import { watchDateProblem } from "@culmen/core/controls";
import { useState, type ReactNode } from "react";
import { useMessages } from "../locale/locale.tsx";
import { present } from "../present.ts";

export function useDateProblem(given: ReactNode) {
  const { t } = useMessages(datePickerMessages);
  const [isFound, setIsFound] = useState(false);
  const [watch] = useState(() => (root: HTMLDivElement | null) => {
    if (root) return watchDateProblem(root, setIsFound);
  });
  return { isFound, watch, error: present(given) || !isFound ? given : t("datePicker.invalid") };
}
