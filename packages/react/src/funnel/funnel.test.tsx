import "@culmen/css/funnel.css";
import { describeFunnel, funnelFixture } from "@culmen/conformance/funnel";
import { expect, test } from "vitest";
import { LocaleProvider } from "../locale/index.ts";
import { mount } from "../story-support/mount.tsx";
import { Funnel } from "./funnel.tsx";

describeFunnel(({ class: className, ...props }, container) =>
  mount(<Funnel {...funnelFixture} {...props} className={className} />, container),
);

const shares = () =>
  [...document.querySelectorAll<HTMLElement>(".culmen-funnel__bar")].map((bar) =>
    bar.style.getPropertyValue("--culmen-funnel-share"),
  );

const rates = () =>
  [...document.querySelectorAll("li")].map(
    (step) => step.querySelector(".culmen-funnel__rate")?.textContent,
  );

test("shows no percentage after a 0, and keeps a larger step inside its bar", () => {
  const dispose = mount(
    <Funnel
      aria-label="Orders"
      steps={[
        { label: "Carts", value: 10 },
        { label: "Saved", value: 25 },
        { label: "Paid", value: 0 },
        { label: "Shipped", value: 5 },
        { label: "Returned", value: Number.NaN },
        { label: "Refunded", value: 1 },
      ]}
    />,
    document.body,
  );
  expect(shares()).toEqual(["100%", "100%", "0%", "50%", "0%", "10%"]);
  expect(rates()).toEqual([
    undefined,
    "250% continued",
    "0% continued",
    undefined,
    undefined,
    undefined,
  ]);
  expect(document.querySelectorAll("li")[4]!.textContent).toBe("ReturnedUnknown");
  dispose();
});

test("draws empty bars when the first step is 0", () => {
  const dispose = mount(
    <Funnel
      aria-label="Orders"
      steps={[
        { label: "Carts", value: 0 },
        { label: "Paid", value: 0 },
      ]}
    />,
    document.body,
  );
  expect(shares()).toEqual(["0%", "0%"]);
  expect(rates()).toEqual([undefined, undefined]);
  dispose();
});

test("formats numbers and percentages in the locale, with the given options", () => {
  const dispose = mount(
    <LocaleProvider locale="de-DE" messages={{ "funnel.continued": "{percent} weiter" }}>
      <Funnel
        aria-label="Umsatz"
        format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
        steps={[
          { label: "Angebote", value: 8000 },
          { label: "Aufträge", value: 1000 },
        ]}
      />
    </LocaleProvider>,
    document.body,
  );
  expect(document.querySelector(".culmen-funnel__value")!.textContent).toBe("8.000\u00a0€");
  expect(rates()).toEqual([undefined, "12,5\u00a0% weiter"]);
  dispose();
});
