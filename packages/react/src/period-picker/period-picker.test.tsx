import "@culmen/css/period-picker.css";
import { describePeriodPicker } from "@culmen/conformance/period-picker";
import { StrictMode } from "react";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { PeriodPicker } from "./period-picker.tsx";

describePeriodPicker(({ class: className, ...props }, container) =>
  mount(
    <StrictMode>
      <PeriodPicker {...props} className={className} />
    </StrictMode>,
    container,
  ),
);

test("reports typed text without a React error when it is removed", async () => {
  const report = vi.spyOn(console, "error");
  const onValueChange = vi.fn();
  const host = document.body.appendChild(document.createElement("div"));
  const { dispose, set } = mountWith(
    true,
    (isShown) => isShown && <PeriodPicker label="Month" onValueChange={onValueChange} />,
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
    report.mockRestore();
  });
  await userEvent.type(host.querySelector("input")!, "2026-12");
  set(false);
  expect(onValueChange.mock.calls.every(([value]) => value === "2026-12")).toBe(true);
  expect(report).not.toHaveBeenCalled();
});

test("gives the input to a ref", () => {
  let field: HTMLInputElement | null = null;
  const attach = (element: HTMLInputElement | null) => {
    if (element) field = element;
  };
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = mount(<PeriodPicker label="Month" ref={attach} />, host);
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
    const host = document.body.appendChild(document.createElement("div"));
    const { dispose, set } = mountWith<object>(
      before,
      (limits) => (
        <PeriodPicker
          label="Period"
          locale="en-US"
          today="2026-10-09"
          onValueChange={onValueChange}
          {...limits}
        />
      ),
      host,
    );
    onTestFinished(() => {
      dispose();
      host.remove();
    });
    const input = host.querySelector("input")!;
    const error = () =>
      document.getElementById(input.getAttribute("aria-describedby")!)?.textContent;
    await userEvent.fill(input, typed);
    await userEvent.keyboard("{Enter}");
    expect(error()).toBe(refusal);
    set(after);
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
  const host = document.body.appendChild(document.createElement("div"));
  const { dispose, set } = mountWith<{ value: string | null; max?: string }>(
    { value: null, max: "2026-06" },
    (given) => <PeriodPicker label="Month" locale="en-US" {...given} />,
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  const input = host.querySelector("input")!;
  await userEvent.fill(input, "December 2026");
  await userEvent.keyboard("{Enter}");
  expect(input.getAttribute("aria-invalid")).toBe("true");
  for (const value of ["2026-12", null]) {
    set({ value });
    expect(input.value).toBe(value ? "December 2026" : "");
    expect(input.hasAttribute("aria-invalid")).toBe(false);
  }
});
