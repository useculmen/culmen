import "@culmen/css/request-form.css";
import {
  describeRequestForm,
  requestFormDetail,
  requestFormFixture,
  requestFormTitle,
} from "@culmen/conformance/request-form";
import { sharedAnnouncer } from "@culmen/core";
import { act } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { mount as mountView, mountWith } from "../story-support/mount.tsx";
import { RequestForm, type RequestFormProps } from "./index.ts";

describeRequestForm(({ class: className, ...props }, container) =>
  mountView(
    <RequestForm
      title={requestFormTitle}
      description={requestFormDetail}
      fields={requestFormFixture}
      onSkip={() => {}}
      {...props}
      className={className}
    />,
    container,
  ),
);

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
  dispose = mountView(
    <RequestForm
      title={requestFormTitle}
      fields={requestFormFixture}
      onAnswer={onAnswer}
      {...props}
    />,
    container,
  );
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

test("draws a date as a date picker, and refuses text that is no date", async () => {
  const { container, onAnswer } = mount({
    fields: [{ name: "day", label: "Day", type: "date", value: "2027-01-15" }],
  });
  await expect.poll(() => container.querySelector(".culmen-date-picker")).not.toBeNull();
  const day = page.getByRole("textbox", { name: "Day" });
  await userEvent.fill(day, "someday");
  await submit();
  expect(onAnswer).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(day.element());
  expect(described(day.element())).toContain("Enter a date");
  await userEvent.fill(day, "2/3/2027");
  await submit();
  expect(onAnswer).toHaveBeenLastCalledWith({ day: "2027-02-03" });
  expect(day.element().getAttribute("aria-invalid")).toBeNull();
});

test("clears the error of a date when a day is picked in the calendar", async () => {
  const { container } = mount({
    fields: [{ name: "day", label: "Day", type: "date", required: true }],
  });
  await expect.poll(() => container.querySelector(".culmen-date-picker")).not.toBeNull();
  const day = page.getByRole("textbox");
  await submit();
  await expect.element(day).toHaveAttribute("aria-invalid", "true");
  await userEvent.click(container.querySelector(".culmen-date-picker button")!);
  await expect.element(page.getByRole("dialog")).toBeVisible();
  await userEvent.click(page.getByRole("gridcell", { name: / 15,/ }));
  await expect.element(day).not.toHaveValue("");
  await expect.poll(() => container.querySelector(".culmen-field__error")).toBeNull();
});

test("keeps the date a person enters before the date picker loads", async () => {
  const { container, onAnswer } = mount({
    fields: [{ name: "day", label: "Day", type: "date" }],
  });
  const native = container.querySelector<HTMLInputElement>("[type=date]")!;
  native.focus();
  native.value = "2027-02-03";
  await import("../date-picker/date-picker.tsx");
  await new Promise(requestAnimationFrame);
  expect(document.activeElement).toBe(native);
  native.blur();
  await expect.poll(() => container.querySelector(".culmen-date-picker")).not.toBeNull();
  await submit();
  expect(onAnswer).toHaveBeenLastCalledWith({ day: "2027-02-03" });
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
  const container = document.body.appendChild(document.createElement("main"));
  const asked = mountWith(
    request("Name the branch"),
    ({ title, fields }) => <RequestForm title={title} fields={fields} />,
    container,
  );
  dispose = asked.dispose;
  const field = () => container.querySelector("input")!;
  await userEvent.type(field(), "ab");
  await submit();
  asked.set(request("Name the branch"));
  expect([field().value, field().getAttribute("aria-invalid")]).toEqual(["ab", "true"]);
  asked.set(request("Name the release"));
  expect([field().value, field().getAttribute("aria-invalid")]).toEqual(["", null]);
});

test.each([
  ["untouched", undefined, "2027-01-14T09:30:15Z"],
  ["changed before it hydrated", "2027-02-01T08:00", new Date("2027-02-01T08:00").toISOString()],
])("a time from a server in another time zone, %s, is the person's own", async (_, typed, sent) => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const onAnswer = vi.fn();
  const view = (at: string) => (
    <RequestForm
      title="Set up the call"
      fields={[{ name: "start", label: "Start", type: "date-time", value: at }]}
      onAnswer={onAnswer}
    />
  );
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = renderToString(view("2027-01-14T23:45:15Z"));
  const time = host.querySelector("input")!;
  if (typed) time.value = typed;
  const root = await act(async () => hydrateRoot(host, view("2027-01-14T09:30:15Z")));
  onTestFinished(async () => {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  });
  expect(new Date(time.value).toISOString().slice(0, 16)).toBe(sent.slice(0, 16));
  host.querySelector("form")!.requestSubmit();
  expect(onAnswer).toHaveBeenLastCalledWith({ start: sent });
});
