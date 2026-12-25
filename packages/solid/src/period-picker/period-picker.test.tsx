import "@culmen/css/period-picker.css";
import { describePeriodPicker } from "@culmen/conformance/period-picker";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { PeriodPicker } from "./period-picker.tsx";

describePeriodPicker((props, container) => {
  const dispose = render(() => <PeriodPicker {...props} />, container);
  flush();
  return dispose;
});

test("gives the input to a ref", () => {
  let field: HTMLInputElement | null = null;
  const attach = (element: HTMLInputElement | null) => {
    if (element) field = element;
  };
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(() => <PeriodPicker label="Month" ref={attach} />, host);
  flush();
  expect(field).toBe(host.querySelector("input"));
  dispose();
  host.remove();
});

const changedLimits = [
  {
    changed: "min",
    typed: "Jan 2026",
    before: { min: "2026-03" },
    after: { min: "2026-01" },
    refusal: "Enter March 2026 or later.",
    value: "2026-01",
    shown: "January 2026",
  },
  {
    changed: "unit",
    typed: "Q4 2026",
    before: { unit: "month" },
    after: { unit: "quarter" },
    refusal: "Enter a month, such as October 2026.",
    value: "2026-Q4",
    shown: "Q4 2026",
  },
] as const;

const confirmations = changedLimits.flatMap((entry) =>
  (["Enter", "Tab"] as const).map((confirm) => ({ ...entry, confirm })),
);

test.each(confirmations)(
  "asks to confirm refused text after $changed changes, and takes it on $confirm",
  async ({ typed, before, after, refusal, value, shown, confirm }) => {
    const onValueChange = vi.fn();
    const [limits, setLimits] = createSignal<object>(before);
    onTestFinished(
      render(
        () => (
          <PeriodPicker
            label="Period"
            locale="en-US"
            today="2026-10-09"
            onValueChange={onValueChange}
            {...limits()}
          />
        ),
        document.body,
      ),
    );
    flush();
    const input = document.querySelector("input")!;
    const error = () =>
      document.getElementById(input.getAttribute("aria-describedby")!)?.textContent;
    await userEvent.fill(input, typed);
    await userEvent.keyboard("{Enter}");
    expect(error()).toBe(refusal);
    setLimits(after);
    flush();
    expect(error()).toBe(`Press Enter to use ${shown}.`);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.validity.customError).toBe(true);
    expect(input.value).toBe(typed);
    expect(onValueChange).not.toHaveBeenCalled();
    input.focus();
    await (confirm === "Enter" ? userEvent.keyboard("{Enter}") : userEvent.tab());
    expect(onValueChange.mock.calls.map(([next]) => next)).toEqual([value]);
    expect(input.value).toBe(shown);
    expect(input.hasAttribute("aria-invalid")).toBe(false);
  },
);

test("forgets refused text once the app holds another value", async () => {
  const [given, setGiven] = createSignal<{ value: string | null; max?: string }>({
    value: null,
    max: "2026-06",
  });
  onTestFinished(
    render(() => <PeriodPicker label="Month" locale="en-US" {...given()} />, document.body),
  );
  flush();
  const input = document.querySelector("input")!;
  await userEvent.fill(input, "December 2026");
  await userEvent.keyboard("{Enter}");
  expect(input.getAttribute("aria-invalid")).toBe("true");
  for (const value of ["2026-12", null]) {
    setGiven({ value });
    flush();
    expect(input.value).toBe(value ? "December 2026" : "");
    expect(input.hasAttribute("aria-invalid")).toBe(false);
  }
});
