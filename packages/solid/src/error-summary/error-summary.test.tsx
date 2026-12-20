import "@culmen/css/error-summary.css";
import { describeErrorSummary, errorSummaryFixture } from "@culmen/conformance/error-summary";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { ErrorSummary } from "./error-summary.tsx";

describeErrorSummary((props, container) => {
  const dispose = render(
    () => <ErrorSummary errors={errorSummaryFixture} autoFocus={false} {...props} />,
    container,
  );
  flush();
  return dispose;
});

let dispose = () => {};

const mount = (autoFocus?: boolean) => {
  dispose = render(
    () => (
      <ErrorSummary
        errors={errorSummaryFixture}
        {...(autoFocus === undefined ? {} : { autoFocus })}
      />
    ),
    document.body,
  );
  flush();
  return document.querySelector<HTMLElement>(".culmen-error-summary")!;
};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

test("takes focus when it appears", async () => {
  const root = mount();
  await vi.waitFor(() => expect(document.activeElement).toBe(root));
});

test("leaves focus alone when told to", async () => {
  const root = mount(false);
  await new Promise((resolve) => setTimeout(resolve));
  expect(document.activeElement).not.toBe(root);
});

test("moves focus to the field, or to the first control inside it, when a link is pressed", () => {
  const email = Object.assign(document.createElement("input"), { id: "email" });
  const start = Object.assign(document.createElement("div"), { id: "start" });
  const hour = document.createElement("input");
  start.append(hour);
  document.body.append(email, start);
  const [first, second] = mount().querySelectorAll<HTMLAnchorElement>("a");
  first!.click();
  expect(document.activeElement).toBe(email);
  second!.click();
  expect(document.activeElement).toBe(hour);
});

test("finds a field by its name when no element has that id", () => {
  const email = Object.assign(document.createElement("input"), { name: "email" });
  const field = document.createElement("div");
  const start = Object.assign(document.createElement("input"), { type: "hidden", name: "start" });
  const visible = document.createElement("input");
  field.append(visible, start);
  document.body.append(email, field);
  const [first, second] = mount().querySelectorAll<HTMLAnchorElement>("a");
  first!.click();
  expect(document.activeElement).toBe(email);
  second!.click();
  expect(document.activeElement).toBe(visible);
});

test("names itself with the default title", () => {
  expect(mount().querySelector("h2")!.textContent).toBe("There is a problem");
});
