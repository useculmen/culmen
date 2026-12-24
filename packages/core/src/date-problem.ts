import type { DatePickerController, DatePickerValue } from "@ui-sdk/core/date-picker";
import { keepEqual } from "./keep-equal.ts";

type RestingDate = string | readonly [string, string] | null;

export function createDateReset(
  controller: DatePickerController,
  withoutLimits: (run: () => void) => void,
) {
  let isQuiet = false;
  const quietly = (run: () => void) => {
    isQuiet = true;
    run();
    isQuiet = false;
  };
  const reset = (resting: RestingDate) => {
    const held = controller.getValue();
    const isHeld = held === resting || (held !== null && keepEqual(held, resting) === held);
    const dropText = () => controller.clear({ reason: "reset" });
    const putBack = () => controller.setValue(resting as DatePickerValue, { reason: "reset" });
    if (!isHeld && resting === null) dropText();
    else {
      quietly(dropText);
      if (isHeld) quietly(putBack);
      else putBack();
    }
  };
  return {
    controller,
    isQuiet: () => isQuiet,
    watch: (root: HTMLElement, restingValue: () => RestingDate) => {
      const page = root.ownerDocument;
      const followLater = (event: Event) => {
        if (event.target !== root.querySelector("input")?.form) return;
        setTimeout(() => {
          if (!event.defaultPrevented) withoutLimits(() => reset(restingValue()));
        });
      };
      page.addEventListener("reset", followLater, true);
      return () => page.removeEventListener("reset", followLater, true);
    },
  };
}

export function watchDateProblem(root: HTMLElement, onChange: (hasProblem: boolean) => void) {
  const report = () => onChange(root.hasAttribute("data-invalid"));
  const observer = new MutationObserver(report);
  observer.observe(root, { attributes: true, attributeFilter: ["data-invalid"] });
  report();
  return () => observer.disconnect();
}
