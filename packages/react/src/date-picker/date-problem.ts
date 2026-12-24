import { datePickerMessages } from "@culmen/core";
import { createDateReset, watchDateProblem } from "@culmen/core/controls";
import { createDatePickerController } from "@ui-sdk/react/date-picker";
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { useMessages } from "../locale/locale.tsx";
import { present } from "../present.ts";

export function useDateProblem(
  given: ReactNode,
  restingValue: string | readonly [string, string] | null,
) {
  const { t } = useMessages(datePickerMessages);
  const [isFound, setIsFound] = useState(false);
  const [isUnlimited, setIsUnlimited] = useState(false);
  const [{ controller, isQuiet, watch: watchReset }] = useState(() =>
    createDateReset(createDatePickerController(), (run) => {
      flushSync(() => setIsUnlimited(true));
      run();
      setIsUnlimited(false);
    }),
  );
  const picker = useRef<HTMLDivElement>(null);
  const [watch] = useState(() => (root: HTMLDivElement | null) => {
    picker.current = root;
    if (root) return watchDateProblem(root, setIsFound);
  });
  const restingNow = useEffectEvent(() => restingValue);
  useEffect(() => watchReset(picker.current!, () => restingNow()), [watchReset]);
  return {
    controller,
    isResetting: isQuiet,
    isUnlimited,
    isFound,
    watch,
    error: present(given) || !isFound ? given : t("datePicker.invalid"),
  };
}
