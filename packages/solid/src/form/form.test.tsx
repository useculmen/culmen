import "@culmen/css/date-range-picker.css";
import "@culmen/css/date-time-field.css";
import "@culmen/css/dialog.css";
import "@culmen/css/file-upload.css";
import "@culmen/css/form.css";
import "@culmen/css/number-field.css";
import "@culmen/css/password-field.css";
import "@culmen/css/select.css";
import "@culmen/css/tree-select.css";
import { describeForm, describeSharedForm, formFixture } from "@culmen/conformance/form";
import { eventFields } from "@culmen/conformance/samples/shared-form";
import { createOperator } from "@culmen/core/engines/bridge";
import { customType, defineFields, type Field } from "@culmen/core/engines/form";
import { render, type JSX } from "@solidjs/web";
import { createSignal, createStore, Errored, flush, For } from "solid-js";
import { afterEach, expect, expectTypeOf, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { DatePicker } from "../date-picker/date-picker.tsx";
import { DateRangePicker } from "../date-range-picker/date-range-picker.tsx";
import { DateTimeField } from "../date-time-field/date-time-field.tsx";
import { Dialog } from "../dialog/dialog.tsx";
import { FileUpload } from "../file-upload/file-upload.tsx";
import { LocaleProvider } from "../locale/locale.tsx";
import { NumberField } from "../number-field/number-field.tsx";
import { PasswordField } from "../password-field/password-field.tsx";
import { Select } from "../select/select.tsx";
import { createStoreSignal } from "../store-signal/store-signal.ts";
import { TreeSelect } from "../tree-select/tree-select.tsx";
import type { FormControl } from "./form-control.ts";
import { Form, type FormProps } from "./form.tsx";

describeForm(({ fields = formFixture, onSave = () => {}, ...props }, container) => {
  const dispose = render(() => <Form fields={fields} onSave={onSave} {...props} />, container);
  flush();
  return dispose;
});

describeSharedForm((you, container) => {
  const dispose = render(() => {
    const answers = createStoreSignal(you.subscribe, you.read);
    return (
      <Form
        title="Plan the event"
        fields={eventFields}
        values={answers()}
        people={you.people}
        onValuesChange={you.answer}
        onSave={() => {}}
      />
    );
  }, container);
  flush();
  return dispose;
});

let dispose = () => {};

afterEach(() => {
  dispose();
  dispose = () => {};
  document.body.replaceChildren();
});

const show = (view: () => JSX.Element) => {
  const host = document.body.appendChild(document.createElement("main"));
  dispose = render(view, host);
  flush();
  return host.querySelector("form")!;
};

const named = (name: string) => document.querySelector<HTMLInputElement>(`[name="${name}"]`)!;

const save = () => userEvent.click(page.getByRole("button", { name: "Save" }));

test("a richer control takes everything it needs from one spread", async () => {
  const fields = defineFields([
    { name: "start", label: "Start", type: "date", required: true },
    { name: "leave", label: "Leave", type: "date-range" },
    { name: "team", label: "Team", type: "choice", options: ["Design", "Sales"] },
    { name: "days", label: "Days", type: "choices", options: ["Monday", "Tuesday"] },
    { name: "seats", label: "Seats", type: "integer", min: 1, max: 3 },
    { name: "secret", label: "Secret", type: "password" },
    { name: "files", label: "Files", type: customType<File[]>() },
    {
      name: "stops",
      label: "Stops",
      type: "list",
      fields: [{ name: "day", label: "Day", type: "date" }],
    },
  ]);
  const onSave = vi.fn<NonNullable<FormProps<typeof fields>["onSave"]>>();
  const form = show(() => (
    <Form
      fields={fields}
      defaultValues={{ leave: ["2026-10-14", "2026-10-16"], stops: [{ day: "2026-10-15" }] }}
      onSave={onSave}
      controls={{
        start: (control) => <DatePicker {...control} locale="en-US" />,
        leave: (control) => <DateRangePicker {...control} locale="en-US" />,
        team: (control) => <Select {...control} />,
        days: (control) => <ToggleDays {...control} />,
        seats: (control) => <NumberField {...control} />,
        secret: (control) => <PasswordField {...control} />,
        files: (control) => <FileUpload {...control} multiple />,
        "stops.day": (control) => <DatePicker {...control} locale="en-US" />,
      }}
    />
  ));
  const entries = () => Object.fromEntries(new FormData(form));
  expect(entries()).toMatchObject({
    "leave.start": "2026-10-14",
    "leave.end": "2026-10-16",
    "stops.0.day": "2026-10-15",
  });
  await save();
  await expect.poll(() => document.activeElement?.className).toContain("culmen-error-summary");
  await userEvent.click(page.getByRole("link", { name: "Start: Enter an answer" }));
  expect(document.activeElement).toBe(page.getByLabelText("Start").element());
  await userEvent.keyboard("10/20/2026{Tab}");
  await userEvent.click(page.getByRole("combobox", { name: "Team" }));
  await userEvent.click(page.getByRole("option", { name: "Sales" }));
  await userEvent.click(page.getByRole("button", { name: "Tuesday" }));
  await userEvent.fill(page.getByLabelText("Seats"), "9");
  await userEvent.fill(page.getByLabelText("Secret").first(), "hunter2");
  const input = form.querySelector<HTMLInputElement>('[type="file"]')!;
  await userEvent.upload(input, new File(["x"], "plan.pdf", { type: "application/pdf" }));
  await save();
  await expect.poll(() => onSave.mock.calls.length).toBe(1);
  expect(onSave.mock.calls[0]![0]).toMatchObject({
    start: "2026-10-20",
    leave: ["2026-10-14", "2026-10-16"],
    team: "Sales",
    days: ["Tuesday"],
    seats: 3,
    secret: "hunter2",
    files: [{ name: "plan.pdf" }],
    stops: [{ day: "2026-10-15" }],
  });
  expectTypeOf(onSave.mock.calls[0]![0].files).toEqualTypeOf<File[] | undefined>();
});

function ToggleDays(props: FormControl<{ type: "choices"; options: readonly string[] }>) {
  return (
    <For each={props.items}>
      {({ value, label }) => (
        <button type="button" onClick={() => props.onValueChange([...props.value, value])}>
          {label}
        </button>
      )}
    </For>
  );
}

const dateInput = () => page.getByLabelText("Date", { exact: true });

const skillsControl = () => page.getByRole("combobox", { name: "Skills" });

const firstAnswer = () => document.querySelector("dd")!.textContent;

test("DateTimeField and TreeSelect work as controls, also after a reset", async () => {
  const fields = defineFields([
    { name: "start", label: "Start", type: "date-time", required: true },
    {
      name: "team",
      label: "Team",
      type: "choice",
      options: ["platform", "design"],
      required: true,
    },
    { name: "skills", label: "Skills", type: "choices", options: ["platform", "design"] },
  ]);
  const teams = [
    { value: "all", label: "All", children: [{ value: "platform", label: "Platform" }] },
    { value: "design", label: "Design" },
  ];
  const onSave = vi.fn<NonNullable<FormProps<typeof fields>["onSave"]>>();
  const start = "2026-10-14T06:30:00.000Z";
  const [isOff, setOff] = createSignal(true);
  show(() => (
    <Form
      fields={fields}
      disabled={isOff()}
      defaultValues={{ team: "platform" }}
      onSave={onSave}
      controls={{
        start: (control) => <DateTimeField {...control} locale="en-US" timeZone="UTC" />,
        team: (control) => <TreeSelect {...control} items={teams} />,
        skills: (control) => <TreeSelect {...control} multiple items={teams} />,
      }}
    />
  ));
  const form = document.querySelector("form")!;
  const inputs = () => [...form.querySelectorAll<HTMLElement>("input, button, [role=combobox]")];
  expect(inputs().filter((input) => !input.matches(":disabled"))).toEqual([]);
  setOff(false);
  flush();
  expect(new FormData(form).get("team")).toBe("platform");
  await userEvent.fill(dateInput(), "10/14/2026");
  await userEvent.click(form.querySelector(".culmen-form__submit")!);
  await expect
    .poll(() => form.querySelector(".culmen-field__error")?.textContent)
    .toBe("Enter an answer");
  form.reset();
  await expect.poll(() => dateInput().element()).toHaveProperty("value", "");
  expect(form.querySelector("[data-invalid]")).toBeNull();
  await userEvent.fill(dateInput(), "10/14/2026");
  await userEvent.keyboard("{Tab}");
  form.querySelector<HTMLElement>(".culmen-time-field__segment")!.focus();
  await userEvent.keyboard("0630AM");
  await expect.poll(() => new FormData(form).get("start")).toBe(start);
  await userEvent.click(skillsControl());
  await userEvent.click(page.getByRole("treeitem", { name: "Design" }));
  await userEvent.keyboard("{Escape}");
  expect(new FormData(form).getAll("skills")).toEqual(["design"]);
  await userEvent.click(page.getByRole("combobox", { name: "Team" }));
  const team = page.getByRole("tree", { name: "Team" });
  await userEvent.click(team.getByRole("treeitem", { name: "Design" }));
  await save();
  await expect
    .poll(() => onSave.mock.calls[0]?.[0])
    .toEqual({ start, team: "design", skills: ["design"] });
});

test("an app's own control saves on change when the person leaves it or the form goes", async () => {
  const onSave = vi.fn();
  show(() => (
    <Form
      fields={defineFields([
        { name: "secret", label: "Secret", type: "password" },
        { name: "seats", label: "Seats", type: "integer" },
      ])}
      saveOn="change"
      controls={{
        secret: (control) => <PasswordField {...control} />,
        seats: (control) => (
          <button type="button" onClick={() => control.onValueChange(4)}>
            Four
          </button>
        ),
      }}
      onSave={onSave}
    />
  ));
  await userEvent.fill(page.getByLabelText("Secret").first(), "hunter2");
  await expect.poll(() => named("secret").value).toBe("hunter2");
  expect(onSave).not.toHaveBeenCalled();
  dispose();
  dispose = () => {};
  expect(onSave.mock.calls.map(([values]) => values)).toEqual([{ secret: "hunter2" }]);
});

test("an app's own control saves a number at once when the focus is elsewhere", async () => {
  const onSave = vi.fn();
  show(() => (
    <Form
      fields={defineFields([
        { name: "secret", label: "Secret", type: "password" },
        { name: "seats", label: "Seats", type: "integer" },
      ])}
      saveOn="change"
      controls={{
        secret: (control) => <PasswordField {...control} />,
        seats: (control) => (
          <button type="button" onClick={() => control.onValueChange(4)}>
            Four
          </button>
        ),
      }}
      onSave={onSave}
    />
  ));
  document.querySelector<HTMLElement>(".culmen-form__field > button")!.click();
  await expect.poll(() => onSave.mock.calls.map(([values]) => values)).toEqual([{ seats: 4 }]);
});

test("a DatePicker does not save the last day away for text that is no date", async () => {
  const onSave = vi.fn();
  const form = show(() => (
    <Form
      fields={defineFields([
        { name: "day", label: "Day", type: "date" },
        { name: "note", label: "Note", type: "text" },
      ])}
      defaultValues={{ day: "2026-10-14" }}
      saveOn="change"
      controls={{ day: (control) => <DatePicker {...control} locale="en-US" /> }}
      onSave={onSave}
    />
  ));
  const errors = () =>
    [...form.querySelectorAll(".culmen-field__error")].map(({ textContent }) => textContent);
  await userEvent.fill(page.getByLabelText("Day"), "junk");
  await userEvent.click(page.getByLabelText("Note"));
  await expect.poll(errors).toEqual(["Enter a date"]);
  await userEvent.keyboard("Hi{Enter}");
  await expect.poll(() => onSave.mock.calls.length).toBe(1);
  expect(onSave.mock.calls[0]![0]).toEqual({ day: "2026-10-14", note: "Hi" });
});

test("a review follows the language of the app", async () => {
  const fields = defineFields([{ name: "day", label: "Day", type: "date" }]);
  const [locale, setLocale] = createSignal("en");
  show(() => (
    <LocaleProvider locale={locale()}>
      <Form
        fields={fields}
        defaultValues={{ day: "2026-10-14" }}
        steps={[
          { label: "Day", fields: ["day"] },
          { label: "Review", review: true },
        ]}
        defaultStep={1}
        onSave={() => {}}
      />
    </LocaleProvider>
  ));
  expect(firstAnswer()).toContain("Oct");
  setLocale("de");
  flush();
  await expect.poll(firstAnswer).toBe("14.10.2026");
});

test("a reset empties the files that the person chose", async () => {
  const fields = defineFields([{ name: "files", label: "Files", type: customType<File[]>() }]);
  const form = show(() => (
    <Form
      fields={fields}
      onSave={() => {}}
      controls={{ files: (control) => <FileUpload {...control} multiple /> }}
    />
  ));
  const names = () => form.querySelectorAll(".culmen-file-upload__item").length;
  await userEvent.upload(
    form.querySelector<HTMLInputElement>('[type="file"]')!,
    new File(["x"], "plan.pdf"),
  );
  await expect.poll(names).toBe(1);
  form.reset();
  await expect.poll(names).toBe(0);
});

test("a custom field without a control says which one is missing", () => {
  const fields = defineFields([{ name: "files", label: "Files", type: "custom" }]);
  show(() => (
    <Errored fallback={(error) => <form>{String(error())}</form>}>
      <Form fields={fields} onSave={() => {}} />
    </Errored>
  ));
  expect(document.body.textContent).toContain('"files"');
});

test("keeps the text and the focus of a field while the fields and the language change", async () => {
  const [fields, setFields] = createSignal<readonly Field[]>(formFixture);
  const [locale, setLocale] = createSignal("en");
  show(() => (
    <LocaleProvider
      locale={locale()}
      {...(locale() === "de" ? { messages: { "form.submit": "Speichern" } } : {})}
    >
      <Form fields={fields()} onSave={() => {}} />
    </LocaleProvider>
  ));
  const input = named("name");
  await userEvent.click(input);
  await userEvent.keyboard("Ad");
  setFields([
    { name: "email", label: "Email", type: "email" },
    ...formFixture.map((field) => ({ ...field, label: `${field.label}!` })),
  ]);
  setLocale("de");
  flush();
  await userEvent.keyboard("a");
  expect(named("name")).toBe(input);
  expect(input.value).toBe("Ada");
  expect(input.labels![0]!.textContent).toBe("Name!");
  expect(named("email")).not.toBeNull();
  await expect.element(page.getByRole("button", { name: "Speichern" })).toBeVisible();
});

test("follows values that the app holds in a store", async () => {
  const [values, setValues] = createStore<{ name: string; news: boolean }>({
    name: "Ada",
    news: false,
  });
  show(() => (
    <Form
      fields={formFixture}
      values={values}
      onValuesChange={({ name = "", news = false }) =>
        setValues((held) => {
          held.name = name.toUpperCase();
          held.news = news;
        })
      }
      onSave={() => {}}
    />
  ));
  await userEvent.fill(named("name"), "Grace");
  await expect.poll(() => named("name").value).toBe("GRACE");
  setValues((held) => {
    held.news = true;
  });
  flush();
  await expect.poll(() => named("news").checked).toBe(true);
});

test("composes in a Dialog, with its own order of fields", async () => {
  const onSave = vi.fn();
  dispose = render(
    () => (
      <Dialog.Root defaultOpen>
        <Dialog.Content>
          <Dialog.Title>Invoice</Dialog.Title>
          <Form.Root fields={formFixture} onSave={onSave}>
            <Dialog.Body>
              <Form.Problems />
              <Form.Fields names={["news"]} />
              <Form.Fields names={["name"]} />
            </Dialog.Body>
            <Dialog.Actions>
              <Form.Submit>Add</Form.Submit>
            </Dialog.Actions>
          </Form.Root>
        </Dialog.Content>
      </Dialog.Root>
    ),
    document.body,
  );
  flush();
  expect([...document.querySelectorAll("input")].map(({ name }) => name)).toEqual(["news", "name"]);
  await userEvent.fill(named("name"), "Ada");
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => onSave.mock.calls[0]?.[0]).toEqual({ name: "Ada", news: false });
});

test("an agent reads, fills and sends the form, but leaves a field the person types in", async () => {
  const onSave = vi.fn();
  const operator = createOperator({ allow: () => true });
  onTestFinished(operator.destroy);
  show(() => (
    <Form fields={formFixture} operator={operator} actionNoun="Invoice" onSave={onSave} />
  ));
  const agent = operator.agent({ id: "planner" });
  const tool = (name: string) => agent.tools().find((one) => one.name === name);
  await expect.poll(() => tool("fillInvoice")).toBeDefined();
  await tool("fillInvoice")!.run({ name: "Ada", news: true });
  await expect.poll(() => named("name").value).toBe("Ada");
  expect(named("news").checked).toBe(true);
  await userEvent.click(named("name"));
  await userEvent.keyboard("{End} L");
  const filled = await tool("fillInvoice")!.run({ name: "Bo", news: false });
  expect(JSON.stringify(filled)).toContain("A person is typing in Name.");
  await expect.poll(() => named("news").checked).toBe(false);
  expect(named("name").value).toBe("Ada L");
  await tool("sendInvoice")!.run({});
  await expect.poll(() => onSave.mock.calls[0]?.[0]).toEqual({ name: "Ada L", news: false });
  dispose();
  dispose = () => {};
  expect(tool("fillInvoice")).toBeUndefined();
});

test("types the values, the errors and the names of a form", () => {
  const fields = defineFields([
    { name: "size", label: "Size", type: "choice", options: ["s", "m"], required: true },
    { name: "note", label: "Note", type: "text" },
  ]);
  type Props = FormProps<typeof fields>;
  expectTypeOf<Parameters<Props["onSave"]>[0]>().toEqualTypeOf<{
    size: "s" | "m";
    note?: string;
  }>();
  expectTypeOf<keyof NonNullable<Props["controls"]>>().toEqualTypeOf<"size" | "note">();
});
