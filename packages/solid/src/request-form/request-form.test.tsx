import "@culmen/css/request-form.css";
import {
  describeRequestForm,
  requestFormDetail,
  requestFormFixture,
  requestFormTitle,
} from "@culmen/conformance/request-form";
import { sharedAnnouncer } from "@culmen/core";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { RequestForm, type RequestFormProps } from "./request-form.tsx";

describeRequestForm((props, container) => {
  const dispose = render(
    () => (
      <RequestForm
        title={requestFormTitle}
        detail={requestFormDetail}
        fields={requestFormFixture}
        onSkip={() => {}}
        {...props}
      />
    ),
    container,
  );
  flush();
  return dispose;
});

let dispose = () => {};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

const submit = () => userEvent.click(page.getByRole("button", { name: "Submit" }));

const described = (element: Element) =>
  element
    .getAttribute("aria-describedby")!
    .split(" ")
    .map((id) => document.getElementById(id)!.textContent);

const mount = (props: Partial<RequestFormProps> = {}) => {
  const container = document.body.appendChild(document.createElement("main"));
  const onAnswer = vi.fn();
  dispose = render(
    () => (
      <RequestForm
        title={requestFormTitle}
        fields={requestFormFixture}
        onAnswer={onAnswer}
        {...props}
      />
    ),
    container,
  );
  flush();
  return { container, onAnswer };
};

test("sends each value under its name, typed, and leaves out what was not filled in", async () => {
  const { onAnswer } = mount();
  await userEvent.type(page.getByRole("textbox", { name: "Name" }), "checkout");
  await userEvent.click(page.getByRole("radio", { name: "Europe" }));
  await submit();
  expect(onAnswer).toHaveBeenLastCalledWith({ name: "checkout", region: "eu", seed: false });
  await userEvent.type(page.getByRole("spinbutton", { name: "Copies" }), "3");
  await userEvent.click(page.getByRole("checkbox"));
  await submit();
  expect(onAnswer).toHaveBeenLastCalledWith({
    name: "checkout",
    region: "eu",
    copies: 3,
    seed: true,
  });
});

test("says what is wrong, focuses the first problem and clears it when it changes", async () => {
  const { container, onAnswer } = mount();
  await userEvent.type(page.getByRole("spinbutton", { name: "Copies" }), "9");
  await submit();
  expect(onAnswer).not.toHaveBeenCalled();
  const name = container.querySelector<HTMLInputElement>("[name=field-0]")!;
  expect(document.activeElement).toBe(name);
  expect(described(name)).toEqual(["Shows in the address.", "Enter an answer"]);
  expect(described(container.querySelector("[role=radiogroup]")!)).toEqual(["Choose an answer"]);
  expect(described(container.querySelector("[name=field-2]")!)).toEqual(["Enter 5 or less"]);
  await userEvent.type(name, "a");
  flush();
  expect(name.getAttribute("aria-invalid")).toBeNull();
  expect(container.querySelectorAll("[data-invalid]")).toHaveLength(2);
});

test("does not drop a number the browser cannot read", async () => {
  const { container, onAnswer } = mount({
    fields: [{ name: "copies", label: "Copies", type: "number" }],
  });
  await userEvent.type(page.getByRole("spinbutton"), "1e");
  await submit();
  expect(onAnswer).not.toHaveBeenCalled();
  expect(container.textContent).toContain("Enter a number");
});

test("starts from the agent's values and sends them back unchanged", async () => {
  const value = {
    body: "Fix login\n\nIt failed twice",
    when: "2027-01-15T09:30:45Z",
    zone: "Lagos",
    prepare: ["notes"],
    day: "2027-01-15",
  };
  const zones = ["Berlin", "Kolkata", "Lagos", "London", "New York", "Tokyo", "Sydney"];
  const { onAnswer } = mount({
    fields: [
      { name: "body", label: "Body", type: "text", value: value.body },
      { name: "when", label: "When", type: "date-time", value: value.when },
      {
        name: "zone",
        label: "Zone",
        type: "choice",
        value: value.zone,
        options: zones.map((label) => ({ value: label, label })),
      },
      {
        name: "prepare",
        label: "Prepare",
        type: "choices",
        value: value.prepare,
        options: ["history", "notes"].map((label) => ({ value: label, label })),
      },
      { name: "day", label: "Day", type: "date", value: value.day },
    ],
  });
  await submit();
  expect(onAnswer).toHaveBeenLastCalledWith(value);
  await userEvent.selectOptions(page.getByRole("combobox"), "No answer");
  await submit();
  expect(onAnswer.mock.lastCall![0]).not.toHaveProperty("zone");
});

test("tells the agent what the person cleared", async () => {
  const { onAnswer } = mount({
    fields: [
      { name: "note", label: "Note", type: "text", value: "Hi" },
      {
        name: "prepare",
        label: "Prepare",
        type: "choices",
        value: ["notes"],
        options: [{ value: "notes", label: "Notes" }],
      },
    ],
  });
  await userEvent.clear(page.getByRole("textbox"));
  await userEvent.click(page.getByRole("checkbox"));
  await submit();
  expect(onAnswer).toHaveBeenLastCalledWith({ note: "", prepare: [] });
});

test("takes any name and any option value an agent gives", async () => {
  const names = ["elements", "disabled", "submit", ""];
  const { container, onAnswer } = mount({
    fields: [
      ...names.map(
        (name) => ({ name, label: `Field ${name}`, type: "text", required: true }) as const,
      ),
      {
        name: "level",
        label: "Level",
        type: "choice",
        required: true,
        options: [{ value: "", label: "Nothing" }],
      },
    ],
  });
  await submit();
  for (const input of container.querySelectorAll<HTMLInputElement>("[type=text]"))
    await userEvent.type(input, "a");
  await userEvent.click(page.getByRole("radio"));
  flush();
  expect(container.querySelector("[data-invalid]")).toBeNull();
  await submit();
  expect(onAnswer).toHaveBeenLastCalledWith({
    ...Object.fromEntries(names.map((name) => [name, "a"])),
    level: "",
  });
});

test("speaks the problem when focus is already on it", async () => {
  const { container } = mount();
  container.querySelector<HTMLInputElement>("[name=field-0]")!.focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => sharedAnnouncer().history().at(-1)?.text).toBe("Enter an answer");
});

const request = (title: string) => ({
  title,
  fields: [{ name: "name", label: "Name", type: "text", min: 3 } as const],
});

test("starts again for another request, and keeps what was typed for the same one", async () => {
  const [asked, setAsked] = createSignal(request("Name the branch"));
  const container = document.body.appendChild(document.createElement("main"));
  dispose = render(() => <RequestForm title={asked().title} fields={asked().fields} />, container);
  flush();
  const field = () => container.querySelector("input")!;
  await userEvent.type(field(), "ab");
  await submit();
  setAsked(request("Name the branch"));
  flush();
  expect([field().value, field().getAttribute("aria-invalid")]).toEqual(["ab", "true"]);
  setAsked(request("Name the release"));
  flush();
  expect([field().value, field().getAttribute("aria-invalid")]).toEqual(["", null]);
});
