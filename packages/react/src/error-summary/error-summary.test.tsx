import "@culmen/css/error-summary.css";
import "@culmen/css/file-upload.css";
import "@culmen/css/tags-input.css";
import { describeErrorSummary, errorSummaryFixture } from "@culmen/conformance/error-summary";
import { afterEach, expect, test, vi } from "vitest";
import { mount as show, mountWith } from "../story-support/mount.tsx";
import { FileUpload } from "../file-upload/file-upload.tsx";
import { TagsInput } from "../tags-input/tags-input.tsx";
import { NumberField } from "../number-field/number-field.tsx";
import { ErrorSummary } from "./error-summary.tsx";

describeErrorSummary(({ class: className, ...props }, container) => {
  return show(
    <ErrorSummary
      errors={errorSummaryFixture}
      autoFocus={false}
      {...props}
      className={className}
    />,
    container,
  );
});

let dispose = () => {};

const mount = (autoFocus?: boolean) => {
  dispose = show(
    <ErrorSummary
      errors={errorSummaryFixture}
      {...(autoFocus === undefined ? {} : { autoFocus })}
    />,
    document.body,
  );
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

test("moves focus to the text of a number field, not to its Decrease button", () => {
  const field = document.createElement("div");
  document.body.append(field);
  const remove = show(<NumberField label="Seats" name="start" defaultValue={5} />, field);
  mount().querySelectorAll<HTMLAnchorElement>("a")[1]!.click();
  expect(document.activeElement).toBe(field.querySelector(".culmen-number-field__input"));
  remove();
});

test.each([
  [
    "FileUpload",
    ".culmen-file-upload__trigger",
    (field: HTMLElement) => show(<FileUpload label="Contract" name="start" />, field),
  ],
  [
    "TagsInput",
    ".culmen-combobox__input",
    (field: HTMLElement) => show(<TagsInput label="Topics" name="start" />, field),
  ],
  [
    "TagsInput with a tag",
    ".culmen-combobox__input",
    (field: HTMLElement) =>
      show(<TagsInput label="Topics" name="start" defaultValue={["css"]} />, field),
  ],
] as const)("moves focus to a %s by its name", (_name, part, draw) => {
  const field = document.createElement("div");
  document.body.append(field);
  const remove = draw(field);
  mount().querySelectorAll<HTMLAnchorElement>("a")[1]!.click();
  expect(document.activeElement).toBe(field.querySelector(part));
  remove();
});

test("names itself with the default title", () => {
  expect(mount().querySelector("h2")!.textContent).toBe("There is a problem");
});

const items = () => [...document.querySelectorAll("li")];

test("keeps the other errors in place when the first is fixed, so they are not read again", () => {
  const errors = ["Enter a name", "Enter a name", "Enter a date"].map((message) => ({ message }));
  const view = mountWith(
    errors,
    (left) => <ErrorSummary errors={left} autoFocus={false} />,
    document.body,
  );
  dispose = view.dispose;
  const before = items();
  view.set(structuredClone(errors));
  expect(items().map((item) => before.indexOf(item))).toEqual([0, 1, 2]);
  view.set(structuredClone(errors.slice(1)));
  expect(items().map((item) => before.indexOf(item))).toEqual([0, 2]);
});

test("gives the app its element, to focus it after another failed submit", () => {
  let given: HTMLDivElement | null = null;
  dispose = show(
    <ErrorSummary
      ref={(element) => {
        given = element;
      }}
      errors={errorSummaryFixture}
      autoFocus={false}
    />,
    document.body,
  );
  given!.focus();
  expect(document.activeElement).toBe(document.querySelector(".culmen-error-summary"));
});
