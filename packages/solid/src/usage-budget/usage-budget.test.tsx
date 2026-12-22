import "@culmen/css/usage-budget.css";
import { describeUsageBudget } from "@culmen/conformance/usage-budget";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test } from "vitest";
import { LocaleProvider } from "../locale/locale.tsx";
import { UsageBudget } from "./usage-budget.tsx";

describeUsageBudget((props, container) => {
  const dispose = render(() => <UsageBudget {...props} />, container);
  flush();
  return dispose;
});

let dispose = () => {};

afterEach(() => dispose());

const meter = () => document.querySelector("[role=meter]")!;

test("follows the amount used, and speaks the provider's language and number format", () => {
  const [used, setUsed] = createSignal(1200);
  dispose = render(
    () => (
      <LocaleProvider
        locale="de-DE"
        messages={{
          "usageBudget.used": "{used} von {limit}",
          "usageBudget.left": "{amount} übrig",
          "usageBudget.over": "{amount} darüber",
        }}
      >
        <UsageBudget label="Tokens" used={used()} limit={2000} />
      </LocaleProvider>
    ),
    document.body,
  );
  flush();
  expect(meter().getAttribute("aria-valuetext")).toBe("1.200 von 2.000, 800 übrig");
  setUsed(3500.5);
  flush();
  expect(meter().getAttribute("aria-valuetext")).toBe("3.500,5 von 2.000, 1.500,5 darüber");
  expect(meter().textContent).toContain("1.500,5 darüber");
  expect(meter().getAttribute("data-tone")).toBe("danger");
});
