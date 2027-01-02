import { render, type JSX } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test } from "vitest";
import { userEvent } from "vitest/browser";
import { Checkbox } from "./checkbox/checkbox.tsx";
import { CheckboxGroup } from "./checkbox-group/checkbox-group.tsx";
import { InputGroup } from "./input-group/input-group.tsx";
import { NativeSelect } from "./native-select/native-select.tsx";
import { NumberField } from "./number-field/number-field.tsx";
import { OtpField } from "./otp-field/otp-field.tsx";
import { PasswordField } from "./password-field/password-field.tsx";
import { PromptEditor } from "./prompt-editor/prompt-editor.tsx";
import { PromptInput } from "./prompt-input/prompt-input.tsx";
import { RadioGroup } from "./radio-group/radio-group.tsx";
import { Rating } from "./rating/rating.tsx";
import { SegmentedControl } from "./segmented-control/segmented-control.tsx";
import { Slider } from "./slider/slider.tsx";
import { Switch } from "./switch/switch.tsx";
import { CodeField } from "./code-field/code-field.tsx";
import { TextArea } from "./text-area/text-area.tsx";
import { TextField } from "./text-field/text-field.tsx";

type Control = HTMLInputElement | HTMLSelectElement;

const items = ["Viewer", "Editor"];
const type = (control: Control) => userEvent.type(control, "Ada");
const press = (control: Control) => userEvent.click(control);

test.each<
  [string, (invalid: () => boolean) => JSX.Element, (control: Control) => Promise<unknown>]
>([
  ["TextField", (invalid) => <TextField label="Name" invalid={invalid()} />, type],
  ["CodeField", (invalid) => <CodeField label="Name" invalid={invalid()} />, type],
  ["TextArea", (invalid) => <TextArea label="Name" invalid={invalid()} />, type],
  ["InputGroup", (invalid) => <InputGroup label="Name" invalid={invalid()} />, type],
  ["PasswordField", (invalid) => <PasswordField label="Name" invalid={invalid()} />, type],
  [
    "NumberField",
    (invalid) => <NumberField label="Seats" invalid={invalid()} />,
    (control) => userEvent.type(control, "3"),
  ],
  [
    "OtpField",
    (invalid) => <OtpField label="Code" invalid={invalid()} />,
    (control) => userEvent.type(control, "3"),
  ],
  ["Checkbox", (invalid) => <Checkbox invalid={invalid()}>Terms</Checkbox>, press],
  [
    "CheckboxGroup",
    (invalid) => <CheckboxGroup label="Role" items={items} invalid={invalid()} />,
    press,
  ],
  ["Switch", (invalid) => <Switch invalid={invalid()}>Alerts</Switch>, press],
  [
    "Slider",
    (invalid) => <Slider label="Seats" invalid={invalid()} />,
    async (control) => {
      control.focus();
      await userEvent.keyboard("{Home}");
    },
  ],
  [
    "NativeSelect",
    (invalid) => <NativeSelect label="Role" items={items} invalid={invalid()} />,
    (control) => userEvent.selectOptions(control, "Editor"),
  ],
  [
    "NativeSelect with a default",
    (invalid) => (
      <NativeSelect label="Role" items={items} defaultValue="Viewer" invalid={invalid()} />
    ),
    (control) => userEvent.selectOptions(control, "Editor"),
  ],
  [
    "NativeSelect with a placeholder",
    (invalid) => (
      <NativeSelect label="Role" items={items} placeholder="Pick one" invalid={invalid()} />
    ),
    (control) => userEvent.selectOptions(control, "Editor"),
  ],
  ["RadioGroup", (invalid) => <RadioGroup label="Role" items={items} invalid={invalid()} />, press],
  [
    "SegmentedControl",
    (invalid) => <SegmentedControl label="Role" items={items} invalid={invalid()} />,
    press,
  ],
  ["Rating", (invalid) => <Rating label="Score" invalid={invalid()} />, press],
])(
  "%s keeps what the person entered when it turns invalid, until a reset",
  async (_, view, enter) => {
    const [invalid, setInvalid] = createSignal(false);
    const form = document.body.appendChild(document.createElement("form"));
    const dispose = render(() => <>{view(invalid)}</>, form);
    onTestFinished(() => {
      dispose();
      form.remove();
    });
    flush();
    const control = form.querySelector<Control>("input, select, textarea")!;
    const read = () => [control.value, (control as HTMLInputElement).checked];
    const initial = read();
    await enter(control);
    const entered = read();
    expect(entered).not.toEqual(initial);
    setInvalid(true);
    flush();
    expect(read()).toEqual(entered);
    form.reset();
    await new Promise((done) => setTimeout(done));
    const reset = read();
    setInvalid(false);
    flush();
    expect(read()).toEqual(reset);
  },
);

test.each<[string, (ref: (element: HTMLElement) => void) => JSX.Element]>([
  ["TextField", (ref) => <TextField label="Name" ref={ref} />],
  ["CodeField", (ref) => <CodeField label="Name" ref={ref} />],
  ["TextArea", (ref) => <TextArea label="Name" ref={ref} />],
  ["InputGroup", (ref) => <InputGroup label="Name" ref={ref} />],
  ["Checkbox", (ref) => <Checkbox ref={ref}>Terms</Checkbox>],
  ["Switch", (ref) => <Switch ref={ref}>Alerts</Switch>],
  ["Slider", (ref) => <Slider label="Seats" ref={ref} />],
  ["RadioGroup", (ref) => <RadioGroup label="Role" items={items} ref={ref} />],
  ["SegmentedControl", (ref) => <SegmentedControl label="Role" items={items} ref={ref} />],
  ["NativeSelect", (ref) => <NativeSelect label="Role" items={items} ref={ref} />],
  ["PromptInput", (ref) => <PromptInput aria-label="Prompt" onSubmit={() => {}} ref={ref} />],
  ["PromptEditor", (ref) => <PromptEditor aria-label="Prompt" onSubmit={() => {}} ref={ref} />],
])("%s gives its control to the caller's ref", (_, view) => {
  const refs: HTMLElement[] = [];
  const dispose = render(() => view((element) => refs.push(element)), document.body);
  flush();
  expect(refs).toEqual([
    document.querySelector("fieldset, select, input, textarea, [role=textbox]"),
  ]);
  dispose();
});

test.each<[string, () => JSX.Element]>([
  ["TextField", () => <TextField label="Name" defaultValue="Ada" />],
  ["CodeField", () => <CodeField label="Name" defaultValue="Ada" />],
  ["TextArea", () => <TextArea label="Name" defaultValue="Ada" />],
  ["InputGroup", () => <InputGroup label="Name" defaultValue="Ada" />],
  ["Checkbox", () => <Checkbox defaultChecked>Terms</Checkbox>],
  ["Switch", () => <Switch defaultChecked>Alerts</Switch>],
  ["Slider", () => <Slider label="Seats" defaultValue={20} />],
  ["RadioGroup", () => <RadioGroup label="Role" items={items} defaultValue="Editor" />],
  ["SegmentedControl", () => <SegmentedControl label="Role" items={items} defaultValue="Editor" />],
  ["NativeSelect", () => <NativeSelect label="Role" items={items} defaultValue="Editor" />],
  [
    "NativeSelect with a placeholder",
    () => <NativeSelect label="Role" items={items} placeholder="Pick one" />,
  ],
])("%s goes back to its default when its form is reset", async (_, view) => {
  const form = document.body.appendChild(document.createElement("form"));
  const dispose = render(view, form);
  onTestFinished(() => {
    dispose();
    form.remove();
  });
  flush();
  const controls = [...form.querySelectorAll<Control>("input, select, textarea")];
  const control = controls[0]!;
  const read = () => [
    form.textContent,
    ...controls.map((each) => [each.value, (each as HTMLInputElement).checked]),
  ];
  const initial = read();
  if (control.matches("[type=checkbox], [type=radio]")) control.click();
  else {
    control.value = control.matches("select") ? "Viewer" : "5";
    control.dispatchEvent(new InputEvent("input", { bubbles: true }));
  }
  flush();
  const entered = read();
  expect(entered).not.toEqual(initial);
  form.addEventListener("reset", (event) => event.preventDefault(), { once: true });
  form.reset();
  await new Promise((done) => setTimeout(done));
  flush();
  expect(read()).toEqual(entered);
  form.reset();
  await new Promise((done) => setTimeout(done));
  flush();
  expect(read()).toEqual(initial);
});

test.each<[string, (initial: () => string) => JSX.Element]>([
  [
    "RadioGroup",
    (initial) => (
      <RadioGroup label="Role" items={["Viewer", "Editor", "Admin"]} defaultValue={initial()} />
    ),
  ],
  [
    "NativeSelect",
    (initial) => (
      <NativeSelect label="Role" items={["Viewer", "Editor", "Admin"]} defaultValue={initial()} />
    ),
  ],
])("%s keeps the answer when its default changes, until a reset", async (_, view) => {
  const [initial, setInitial] = createSignal("Viewer");
  const form = document.body.appendChild(document.createElement("form"));
  const dispose = render(() => <>{view(initial)}</>, form);
  onTestFinished(() => {
    dispose();
    form.remove();
  });
  flush();
  const answer = () => form.querySelector<Control>("input:checked, select")!.value;
  const radio = form.querySelector<HTMLInputElement>("input[value=Editor]");
  if (radio) await userEvent.click(radio);
  else await userEvent.selectOptions(form.querySelector("select")!, "Editor");
  setInitial("Admin");
  flush();
  expect(answer()).toBe("Editor");
  form.reset();
  await new Promise((done) => setTimeout(done));
  expect(answer()).toBe("Admin");
  setInitial("Viewer");
  flush();
  expect(answer()).toBe("Viewer");
});

test("keeps a chosen file and a half-typed number when the field turns invalid", async () => {
  const [invalid, setInvalid] = createSignal(false);
  const dispose = render(
    () => (
      <>
        <TextField label="File" type="file" invalid={invalid()} />
        <TextField label="Seats" type="number" invalid={invalid()} />
      </>
    ),
    document.body,
  );
  onTestFinished(dispose);
  flush();
  const [file, seats] = document.querySelectorAll("input");
  await userEvent.upload(file!, new File(["a"], "a.txt"));
  await userEvent.type(seats!, "1e");
  setInvalid(true);
  flush();
  expect(file!.files).toHaveLength(1);
  expect(seats!.validity.badInput).toBe(true);
});

test("a choice the app controls stays when its form is reset", async () => {
  const form = document.body.appendChild(document.createElement("form"));
  const dispose = render(
    () => (
      <>
        <RadioGroup label="Role" name="role" items={items} value="Editor" />
        <NativeSelect label="Team role" name="team" items={items} value="Editor" />
      </>
    ),
    form,
  );
  flush();
  form.reset();
  await new Promise((done) => setTimeout(done));
  expect([...new FormData(form).values()]).toEqual(["Editor", "Editor"]);
  dispose();
  form.remove();
});

const role = (value: string) => ({ value, label: value });

test.each<[string, (given: () => ReturnType<typeof role>[]) => JSX.Element]>([
  ["NativeSelect", (given) => <NativeSelect label="Role" items={given()} defaultValue="Viewer" />],
  ["RadioGroup", (given) => <RadioGroup label="Role" items={given()} defaultValue="Viewer" />],
  [
    "SegmentedControl",
    (given) => <SegmentedControl label="Role" items={given()} defaultValue="Viewer" />,
  ],
])("%s keeps the choice when the app gives its items again", async (_, view) => {
  const [given, setGiven] = createSignal(items.map((value) => role(value)));
  const dispose = render(() => <>{view(given)}</>, document.body);
  onTestFinished(dispose);
  flush();
  const select = document.querySelector("select");
  if (select) await userEvent.selectOptions(select, "Editor");
  else await userEvent.click(document.querySelector("[value=Editor]")!);
  setGiven([...items, "Admin"].map((value) => role(value)));
  flush();
  expect(document.querySelectorAll("option, input")).toHaveLength(3);
  expect(document.querySelector<Control>("select, input:checked")!.value).toBe("Editor");
});
