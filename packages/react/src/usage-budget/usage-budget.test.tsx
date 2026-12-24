import "@culmen/css/usage-budget.css";
import { describeUsageBudget } from "@culmen/conformance/usage-budget";
import { afterEach, expect, test } from "vitest";
import { LocaleProvider } from "../locale/locale.tsx";
import { mount, mountWith } from "../story-support/mount.tsx";
import { UsageBudget } from "./usage-budget.tsx";

describeUsageBudget(({ class: className, ...props }, container) =>
  mount(<UsageBudget {...props} className={className} />, container),
);

let dispose = () => {};

afterEach(() => dispose());

const meter = () => document.querySelector("[role=meter]")!;

test("follows the amount used, and speaks the provider's language and number format", () => {
  const shown = mountWith(
    1200,
    (used) => (
      <LocaleProvider
        locale="de-DE"
        messages={{
          "usageBudget.used": "{used} von {limit}",
          "usageBudget.left": "{amount} übrig",
          "usageBudget.over": "{amount} darüber",
        }}
      >
        <UsageBudget label="Tokens" used={used} limit={2000} />
      </LocaleProvider>
    ),
    document.body,
  );
  dispose = shown.dispose;
  expect(meter().getAttribute("aria-valuetext")).toBe("1.200 von 2.000, 800 übrig");
  shown.set(3500.5);
  expect(meter().getAttribute("aria-valuetext")).toBe("3.500,5 von 2.000, 1.500,5 darüber");
  expect(meter().textContent).toContain("1.500,5 darüber");
  expect(meter().getAttribute("data-tone")).toBe("danger");
});
