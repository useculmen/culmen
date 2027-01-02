import "@culmen/css/button.css";
import { changeReviewFixture } from "@culmen/conformance/change-review";
import { createOperator, type Operator, type OperatorOptions } from "@culmen/core/engines/bridge";
import { isWaiting } from "@culmen/core/engines/operate";
import type { ChangeDetails } from "@culmen/core";
import { render, type JSX } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { AlertDialog } from "./alert-dialog/alert-dialog.tsx";
import { Button } from "./button/button.tsx";
import { ChangeReview } from "./change-review/change-review.tsx";
import { Checkbox } from "./checkbox/checkbox.tsx";
import { Autocomplete } from "./autocomplete/autocomplete.tsx";
import { Combobox } from "./combobox/combobox.tsx";
import { DataTable } from "./data-table/data-table.tsx";
import { DatePicker } from "./date-picker/date-picker.tsx";
import { DateRangePicker } from "./date-range-picker/date-range-picker.tsx";
import { Listbox } from "./listbox/listbox.tsx";
import { NativeSelect } from "./native-select/native-select.tsx";
import { NumberField } from "./number-field/number-field.tsx";
import { PeriodPicker } from "./period-picker/period-picker.tsx";
import { RepeatField } from "./repeat-field/repeat-field.tsx";
import { PasswordField } from "./password-field/password-field.tsx";
import { PromptInput } from "./prompt-input/prompt-input.tsx";
import { Question } from "./question/question.tsx";
import { RadioGroup } from "./radio-group/radio-group.tsx";
import { ColorPicker } from "./color-picker/color-picker.tsx";
import { Rating } from "./rating/rating.tsx";
import { SegmentedControl } from "./segmented-control/segmented-control.tsx";
import { Select } from "./select/select.tsx";
import { SignIn } from "./sign-in/sign-in.tsx";
import { Slider } from "./slider/slider.tsx";
import { Switch } from "./switch/switch.tsx";
import { CodeField } from "./code-field/code-field.tsx";
import { TextArea } from "./text-area/text-area.tsx";
import { TextField } from "./text-field/text-field.tsx";
import { TimeField } from "./time-field/time-field.tsx";
import { Toggle } from "./toggle/toggle.tsx";
import { UndoDeadline } from "./undo-deadline/undo-deadline.tsx";

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const cleanup of cleanups.splice(0).toReversed()) cleanup();
});

const mount = (element: () => JSX.Element, options?: OperatorOptions) => {
  const container = document.body.appendChild(document.createElement("div"));
  container.className = "culmen";
  const dispose = render(element, container);
  flush();
  const operator = createOperator(options);
  cleanups.push(() => {
    operator.destroy();
    dispose();
    container.remove();
  });
  const agent = operator.agent({ id: "planner" });
  const set = (ref: string, action: string, value: unknown) =>
    agent.act({ steps: [{ ref, action, args: [value] }] });
  const undoAll = (made: Operator = operator) =>
    made.changes.undo(
      made.changes
        .changes()
        .filter(({ by }) => by.kind === "agent")
        .map(({ id }) => id),
    );
  return { container, operator, agent, set, undoAll };
};

const items = ["Viewer", "Editor", "Admin"];

const controls = [
  [
    "TextField",
    () => <TextField label="Field" defaultValue="Apollo" />,
    "setValue",
    "Apollo",
    "Atlas",
  ],
  [
    "CodeField",
    () => <CodeField label="Field" defaultValue="Apollo" />,
    "setValue",
    "Apollo",
    "Atlas",
  ],
  [
    "TextArea",
    () => <TextArea label="Field" defaultValue="Apollo" />,
    "setValue",
    "Apollo",
    "Atlas",
  ],
  ["Checkbox", () => <Checkbox>Field</Checkbox>, "setChecked", false, true],
  ["Switch", () => <Switch>Field</Switch>, "setChecked", false, true],
  [
    "RadioGroup",
    () => <RadioGroup label="Field" items={items} defaultValue="Viewer" />,
    "setValue",
    "Viewer",
    "Admin",
  ],
  [
    "SegmentedControl",
    () => <SegmentedControl label="Field" items={items} defaultValue="Viewer" />,
    "setValue",
    "Viewer",
    "Admin",
  ],
  [
    "NativeSelect",
    () => <NativeSelect label="Field" items={items} defaultValue="Viewer" />,
    "setValue",
    "Viewer",
    "Admin",
  ],
  [
    "NativeSelect, empty",
    () => <NativeSelect label="Field" items={["", ...items]} />,
    "setValue",
    "",
    "Admin",
  ],
  ["Rating", () => <Rating label="Field" defaultValue={2} />, "setValue", "2", "5"],
  [
    "ColorPicker",
    () => <ColorPicker label="Field" defaultValue="#0ea5e9" />,
    "setValue",
    "#0ea5e9",
    "#22c55e",
  ],
  ["Slider", () => <Slider label="Field" defaultValue={20} />, "setValue", 20, 60],
  [
    "Select",
    () => <Select label="Field" items={items} defaultValue="Viewer" />,
    "setValue",
    "Viewer",
    "Admin",
  ],
  [
    "Listbox",
    () => <Listbox label="Field" items={items} defaultValue="Viewer" />,
    "setValue",
    "Viewer",
    "Admin",
  ],
  [
    "Autocomplete",
    () => <Autocomplete label="Field" items={items} defaultValue="Viewer" />,
    "setValue",
    "Viewer",
    "Head of tea",
  ],
  ["Select, empty", () => <Select label="Field" items={items} />, "setValue", null, "Admin"],
  ["Combobox, empty", () => <Combobox label="Field" items={items} />, "setValue", null, "Admin"],
  ["NumberField", () => <NumberField label="Field" defaultValue={2} />, "setValue", 2, 5],
  ["NumberField, empty", () => <NumberField label="Field" />, "setValue", null, 5],
  [
    "DatePicker",
    () => <DatePicker label="Field" defaultValue="2026-12-01" />,
    "setValue",
    "2026-12-01",
    "2026-12-24",
  ],
  [
    "PeriodPicker",
    () => <PeriodPicker label="Field" locale="en-US" defaultValue="2026-08" />,
    "setValue",
    "August 2026",
    "December 2026",
  ],
  [
    "RepeatField",
    () => <RepeatField label="Field" start="2027-03-09" defaultValue="FREQ=WEEKLY" />,
    "setValue",
    "week",
    "month",
  ],
  [
    "TimeField",
    () => <TimeField label="Field" defaultValue="09:30" />,
    "setValue",
    "09:30",
    "14:15",
  ],
  ["Toggle", () => <Toggle>Field</Toggle>, "setPressed", false, true],
] as const;

test.each(controls)(
  "an agent sets %s and the person undoes it",
  async (_, view, action, before, after) => {
    const { agent, set, operator, undoAll } = mount(view);
    const key = action.slice(3).toLowerCase();
    const held = () =>
      agent
        .snapshot()
        .find(({ actions, label }) => actions.includes(action) && label === "Field")?.[key];
    expect(held()).toEqual(before);
    const result = await set("Field", action, after);
    expect(result.error).toBeUndefined();
    expect(held()).toEqual(after);
    expect(operator.changes.changes()).toMatchObject([
      { label: "Field", before, after, by: { id: "planner" } },
    ]);
    expect(await undoAll()).toMatchObject([{ status: "undone", covered: false }]);
    expect(held()).toEqual(before);
  },
);

test("an agent sets a grouped TextField with or without its spaces", async () => {
  const onValueChange = vi.fn();
  const { set, undoAll } = mount(() => (
    <TextField label="Card" groups={4} defaultValue="12345" onValueChange={onValueChange} />
  ));
  const card = page.getByLabelText("Card");
  await expect.element(card).toHaveValue("1234 5");
  expect((await set("Card", "setValue", "1234567890")).error).toBeUndefined();
  expect(onValueChange.mock.lastCall![0]).toBe("1234567890");
  await expect.element(card).toHaveValue("1234 5678 90");
  expect((await set("Card", "setValue", "4242 4242")).error).toBeUndefined();
  expect(onValueChange.mock.lastCall![0]).toBe("42424242");
  await undoAll();
  await expect.element(card).toHaveValue("1234 5");
  expect(onValueChange.mock.lastCall![0]).toBe("12345");
});

const refuse = (_: unknown, details: ChangeDetails) => {
  if (details.source === "agent") details.cancel();
};

const press = (agent: ReturnType<Operator["agent"]>, ref: string) =>
  agent.act({ steps: [{ ref, action: "press" }] });

const last = (fn: ReturnType<typeof vi.fn>) => fn.mock.lastCall![1] as ChangeDetails;

test("undoing the agent keeps what the person typed since, in a controlled form", async () => {
  const onName = vi.fn();
  const [name, setName] = createSignal("Apollo");
  const [active, setActive] = createSignal(false);
  const { set, undoAll, operator } = mount(() => (
    <form>
      <TextField
        label="Name"
        value={name()}
        onValueChange={(value, details) => {
          onName(value, details);
          setName(value);
        }}
      />
      <Checkbox checked={active()} onCheckedChange={(value) => setActive(value)}>
        Active
      </Checkbox>
    </form>
  ));
  expect((await set("Name", "setValue", "Atlas")).ok).toBe(true);
  expect(last(onName)).toMatchObject({ source: "agent", agentId: "planner" });
  expect((await set("Active", "setChecked", true)).ok).toBe(true);
  await expect.element(page.getByLabelText("Active")).toBeChecked();
  await userEvent.fill(page.getByLabelText("Name"), "Artemis");
  expect(last(onName).source).not.toBe("agent");
  expect(operator.changes.changes().filter(isWaiting)).toMatchObject([{ label: "Active" }]);
  await undoAll();
  await expect.element(page.getByLabelText("Name")).toHaveValue("Artemis");
  await expect.element(page.getByLabelText("Active")).not.toBeChecked();
});

test("a callback can refuse an agent on every native control", async () => {
  const { agent, set, operator } = mount(() => (
    <>
      <TextField label="Name" defaultValue="Apollo" onValueChange={refuse} />
      <Checkbox onCheckedChange={refuse}>Active</Checkbox>
      <RadioGroup label="Role" items={items} defaultValue="Viewer" onValueChange={refuse} />
      <NativeSelect label="Team" items={items} defaultValue="Viewer" onValueChange={refuse} />
      <Slider label="Seats" defaultValue={20} onValueChange={refuse} />
    </>
  ));
  const results = [
    await set("Name", "setValue", "Atlas"),
    await set("Active", "setChecked", true),
    await set("Role", "setValue", "Admin"),
    await set("Team", "setValue", "Admin"),
    await set("Seats", "setValue", 60),
  ];
  expect(results.map(({ ok }) => ok)).toEqual([false, false, false, false, false]);
  const shown = agent.snapshot().filter(({ offPage }) => !offPage);
  expect(shown.map(({ value, checked }) => value ?? checked)).toEqual([
    "Apollo",
    false,
    "Viewer",
    "Viewer",
    20,
  ]);
  expect(operator.changes.changes()).toEqual([]);
});

test("submitting a form or pressing a danger button waits for the person", async () => {
  const onSubmit = vi.fn((event: Event) => event.preventDefault());
  const onDelete = vi.fn();
  const onSave = vi.fn();
  const view = () => (
    <form onSubmit={onSubmit}>
      <Button onClick={onSave}>Preview</Button>
      <Button type="submit">Send</Button>
      <Button danger onClick={onDelete}>
        Delete
      </Button>
    </form>
  );
  const alone = mount(view);
  expect((await press(alone.agent, "Preview")).ok).toBe(true);
  expect(onSave).toHaveBeenCalledOnce();
  const refused = [await press(alone.agent, "Send"), await press(alone.agent, "Delete")];
  expect(refused.map(({ error }) => error?.message)).toEqual([
    expect.stringContaining("Needs a person"),
    expect.stringContaining("Needs a person"),
  ]);
  expect(onSubmit).not.toHaveBeenCalled();
  expect(onDelete).not.toHaveBeenCalled();
  for (const cleanup of cleanups.splice(0).toReversed()) cleanup();

  const allow = vi.fn((step: { confirm?: string }) => step.confirm !== undefined);
  const asked = mount(view, { allow });
  expect((await press(asked.agent, "Delete")).ok).toBe(true);
  expect(allow.mock.lastCall![0]).toMatchObject({
    confirm: 'Presses "Delete"',
    by: { id: "planner" },
  });
  expect(onDelete).toHaveBeenCalledOnce();
});

test("each of two agents is credited with its own change, also while one waits for approval", async () => {
  const onChange = vi.fn();
  const { promise, resolve } = Promise.withResolvers<boolean>();
  const { operator } = mount(
    () => (
      <>
        <TextField label="Name" onValueChange={(_, { agentId }) => onChange("Name", agentId)} />
        <Select
          label="Role"
          items={items}
          onValueChange={(_, { agentId }) => onChange("Role", agentId)}
        />
      </>
    ),
    { allow: ({ by }) => by.id !== "slow" || promise },
  );
  const act = (id: string, ref: string, value: string) =>
    operator.agent({ id }).act({ steps: [{ ref, action: "setValue", args: [value] }] });
  const slow = act("slow", "Name", "Atlas");
  await act("quick", "Role", "Admin");
  await operator.changes.undo([operator.changes.changes()[0]!.id]);
  resolve(true);
  await slow;
  expect(onChange.mock.calls).toEqual([
    ["Role", "quick"],
    ["Role", undefined],
    ["Name", "slow"],
  ]);
  expect(operator.changes.changes().map(({ by }) => by.id)).toEqual(["quick", "slow"]);
});

test("a secret stays hidden from the agent and out of the changes", async () => {
  const { agent, set, operator } = mount(() => <PasswordField label="Password" />);
  expect((await set("Password", "setValue", "hunter2")).ok).toBe(true);
  expect(JSON.stringify(agent.snapshot())).not.toContain("hunter2");
  expect(operator.changes.changes()).toEqual([]);
});

test("a table and controls that arrive later can be operated, and removed ones cannot", async () => {
  const [shown, setShown] = createSignal(false);
  const { agent, set, operator, container } = mount(() => (
    <>
      <DataTable
        caption="People"
        data={[{ name: "Ada" }, { name: "Grace" }]}
        columns={[{ key: "name", header: "Name", sortable: true }]}
        getRowId={(person) => person.name}
        selectable
      />
      {shown() && <TextField label="Note" defaultValue="a" />}
    </>
  ));
  const actions = () =>
    agent
      .snapshot()
      .filter(({ offPage }) => !offPage)
      .flatMap((found) => found.actions);
  const before = actions().length;
  expect(before).toBeGreaterThan(3);
  await agent.act({ steps: [{ ref: "Name", action: "press" }] });
  expect(container.querySelector("th[aria-sort]")?.getAttribute("aria-sort")).toBe("ascending");
  setShown(true);
  flush();
  await vi.waitFor(() => expect(actions()).toHaveLength(before + 1));
  await set("Note", "setValue", "b");
  setShown(false);
  flush();
  await vi.waitFor(() => expect(actions()).toHaveLength(before));
  expect(await operator.changes.undo(operator.changes.changes().map(({ id }) => id))).toMatchObject(
    [{ status: "open", problem: { status: "rejected" } }],
  );
});

test("the delete button of an open dialog needs the person", async () => {
  const onConfirm = vi.fn();
  const { agent } = mount(() => (
    <AlertDialog.Root>
      <AlertDialog.Trigger>Remove</AlertDialog.Trigger>
      <AlertDialog.Content>
        <AlertDialog.Title>Delete project?</AlertDialog.Title>
        <AlertDialog.Actions>
          <AlertDialog.Close danger onClick={onConfirm}>
            Delete
          </AlertDialog.Close>
        </AlertDialog.Actions>
      </AlertDialog.Content>
    </AlertDialog.Root>
  ));
  const { error } = await agent.act({
    steps: [
      { ref: "Remove", action: "press" },
      { ref: "dialog", action: "press", args: ["Delete"] },
    ],
  });
  expect(error?.message).toContain("person");
  expect(onConfirm).not.toHaveBeenCalled();
});

test("a button that submits or resets a form waits for the person however it is written", async () => {
  const onSubmit = vi.fn((event: Event) => event.preventDefault());
  const { agent, container } = mount(() => <div />);
  const form = container.appendChild(document.createElement("form"));
  form.id = "order";
  form.addEventListener("submit", onSubmit);
  form.innerHTML = '<button>Plain</button><button type="bogus">Bogus</button>';
  form.insertAdjacentHTML("beforeend", '<button type="reset">Reset</button>');
  form.insertAdjacentHTML("afterend", '<button form="order">Outside</button>');
  for (const name of ["Plain", "Bogus", "Reset", "Outside"])
    expect((await press(agent, name)).error?.message).toContain("Needs a person");
  expect(onSubmit).not.toHaveBeenCalled();
});

test("an approval counts only for the wording the person saw", async () => {
  const onClick = vi.fn();
  const [name, setName] = createSignal("Delete draft");
  const { agent } = mount(
    () => (
      <Button danger onClick={onClick}>
        {name()}
      </Button>
    ),
    {
      allow: ({ confirm }) => {
        if (confirm?.includes("draft")) setName("Delete account");
        flush();
        return true;
      },
    },
  );
  expect((await press(agent, "Delete draft")).ok).toBe(false);
  expect(onClick).not.toHaveBeenCalled();
  expect((await press(agent, "Delete account")).ok).toBe(true);
});

test("an approval that never comes does not hold up other agents", async () => {
  const { promise, resolve } = Promise.withResolvers<boolean>();
  const { operator, set } = mount(() => <TextField label="Name" />, {
    allow: ({ by }) => by.id !== "slow" || promise,
  });
  const stop = new AbortController();
  const slow = operator
    .agent({ id: "slow" })
    .act({ steps: [{ ref: "Name", action: "setValue", args: ["a"] }] }, { signal: stop.signal });
  setTimeout(() => stop.abort(), 50);
  expect((await slow).ok).toBe(false);
  resolve(true);
  expect((await set("Name", "setValue", "b")).ok).toBe(true);
  expect((await set("Name", "setValue", "c")).ok).toBe(true);
});

test("destroying one operator leaves another one guarded, and stops its own agents", async () => {
  const { agent, operator } = mount(() => <Button danger>Delete</Button>);
  const other = createOperator();
  cleanups.push(other.destroy);
  operator.destroy();
  await expect(press(agent, "Delete")).rejects.toThrow("destroyed");
  expect(() => agent.snapshot()).toThrow("destroyed");
  const { error } = await press(other.agent({ id: "second" }), "Delete");
  expect(error?.message).toContain("Needs a person");
});

test("what the person types while an agent acts stays the person's", async () => {
  const onName = vi.fn();
  const { set, operator } = mount(() => (
    <>
      <TextField label="Name" onValueChange={onName} />
      <TextField label="Team" />
    </>
  ));
  const typed = new AbortController();
  const keepActing = async () => {
    for (let count = 1; !typed.signal.aborted; count += 1)
      await set("Team", "setValue", `${count}`);
  };
  const acting = keepActing();
  await userEvent.fill(page.getByLabelText("Name"), "Mine");
  typed.abort();
  await acting;
  expect(last(onName).agentId).toBeUndefined();
  expect(last(onName).source).not.toBe("agent");
  expect(new Set(operator.changes.changes().map(({ label }) => label))).toEqual(new Set(["Team"]));
});

test("an agent that presses send is credited with emptying the prompt", async () => {
  const onValueChange = vi.fn();
  const { agent } = mount(
    () => <PromptInput aria-label="Message" defaultValue="Hello" onValueChange={onValueChange} />,
    { allow: () => true },
  );
  const send = agent.snapshot().find(({ label }) => label?.startsWith("Send"))!;
  expect((await press(agent, send.ref)).ok).toBe(true);
  expect(onValueChange.mock.lastCall![0]).toBe("");
  expect(last(onValueChange)).toMatchObject({ source: "agent", agentId: "planner" });
});

test("a password stays secret after it is shown, and a read-only field stays as it is", async () => {
  const { agent, set } = mount(() => (
    <>
      <PasswordField label="Password" defaultValue="hunter2" />
      <TextField label="Code" value="A1" readonly />
    </>
  ));
  document.querySelector<HTMLInputElement>('[type="password"]')!.type = "text";
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(JSON.stringify(agent.snapshot())).not.toContain("hunter2");
  expect((await set("Code", "setValue", "B2")).ok).toBe(false);
  await expect.element(page.getByLabelText("Code")).toHaveValue("A1");
});

test("an agent cannot answer or approve in place of the person", async () => {
  const { agent } = mount(() => (
    <>
      <Question
        question="Which scope?"
        options={[{ value: "one", label: "One" }]}
        onAnswer={() => {}}
      />
      <ChangeReview changes={changeReviewFixture} onKeep={() => {}} onUndo={() => {}} />
      <UndoDeadline onUndo={() => {}} onExtend={() => {}} until={Date.now() + 120_000} />
      <SignIn onPassword={() => ({ status: "done" })} defaultEmail="mona@example.com" />
    </>
  ));
  expect(agent.snapshot().filter(({ offPage }) => !offPage)).toEqual([]);
});

test("nothing stays on the page when work is still queued at destroy", async () => {
  const [name, setName] = createSignal("Delete draft");
  const { container, set, operator } = mount(() => (
    <>
      <TextField label="Name" />
      <Button danger>{name()}</Button>
    </>
  ));
  await set("Name", "setValue", "a");
  const queued = [set("Name", "setValue", "b"), operator.agent({ id: "second" }).query({})];
  const settled = Promise.allSettled(queued);
  operator.destroy();
  await settled;
  const ids = operator.changes.changes().map(({ id }) => id);
  expect(await operator.changes.undo(ids)).toMatchObject([{ status: "open" }]);
  expect(container.querySelector("[data-agent-confirm]")).toBeNull();
  setName("Delete account");
  flush();
  const next = createOperator();
  cleanups.push(next.destroy);
  const { error } = await press(next.agent({ id: "third" }), "Delete account");
  expect(error?.message).toContain('Presses "Delete account"');
});

test("undo returns to what the app set in the middle of an agent's steps", async () => {
  const [city, setCity] = createSignal("");
  const { agent, undoAll } = mount(() => (
    <>
      <TextField label="Country" onValueChange={() => setCity("Paris")} />
      <TextField label="City" value={city()} onValueChange={(value) => setCity(value)} />
    </>
  ));
  const { error } = await agent.act({
    steps: [
      { ref: "Country", action: "setValue", args: ["France"] },
      { ref: "City", action: "expect", args: ["Paris"] },
      { ref: "City", action: "setValue", args: ["Lyon"] },
    ],
  });
  expect(error).toBeUndefined();
  await undoAll();
  await expect.element(page.getByLabelText("City")).toHaveValue("Paris");
});

test("a value of the wrong type or length is refused", async () => {
  const { set } = mount(() => (
    <>
      <Checkbox>Terms</Checkbox>
      <TextField label="Code" maxlength={3} />
    </>
  ));
  expect((await set("Terms", "setChecked", "false")).ok).toBe(false);
  expect((await set("Code", "setValue", "abcdef")).ok).toBe(false);
  await expect.element(page.getByLabelText("Terms")).not.toBeChecked();
  await expect.element(page.getByLabelText("Code")).toHaveValue("");
});

test("undo leaves a control alone when it cannot take the earlier value", async () => {
  const { container, set, undoAll } = mount(() => (
    <>
      <NativeSelect label="Role" items={items} defaultValue="Viewer" />
      <Slider label="Seats" defaultValue={20} />
      <TextField label="Name" />
    </>
  ));
  await set("Role", "setValue", "Admin");
  await set("Seats", "setValue", 60);
  await set("Name", "setValue", "Atlas");
  container.querySelector("option")!.remove();
  container.querySelector<HTMLInputElement>('[type="range"]')!.min = "40";
  container.querySelector<HTMLInputElement>('input:not([type="range"])')!.readOnly = true;
  const undone = await undoAll();
  expect(undone.map(({ status }) => status)).toEqual(["open", "open", "open"]);
  await expect.element(page.getByLabelText("Role")).toHaveValue("Admin");
  await expect.element(page.getByLabelText("Seats")).toHaveValue("60");
  await expect.element(page.getByLabelText("Name")).toHaveValue("Atlas");
});

test("a refusal by another control does not hide a change that was made", async () => {
  const { set, operator } = mount(() => (
    <>
      <TextField
        label="Name"
        onValueChange={() => document.querySelector<HTMLInputElement>("[type=checkbox]")!.click()}
      />
      <Checkbox onCheckedChange={(_, details) => details.cancel()}>Active</Checkbox>
    </>
  ));
  expect((await set("Name", "setValue", "b")).ok).toBe(true);
  expect(operator.changes.changes()).toMatchObject([{ label: "Name", after: "b" }]);
});

test("a second operator sees what the first one undid", async () => {
  const { set, undoAll } = mount(() => <TextField label="Name" defaultValue="Apollo" />);
  const second = createOperator();
  cleanups.push(second.destroy);
  await set("Name", "setValue", "Atlas");
  await undoAll();
  expect(second.changes.changes().filter(isWaiting)).toEqual([]);
});

const nativeButton = (attributes: string, text = "") => {
  const { agent, container } = mount(() => <div />, {
    allow: ({ confirm }) => {
      container.dispatchEvent(new CustomEvent("asked", { detail: confirm ?? "" }));
      return true;
    },
  });
  container.insertAdjacentHTML("beforeend", `<button ${attributes}>${text}</button>`);
  const button = container.querySelector("button")!;
  const onClick = vi.fn();
  button.addEventListener("click", onClick);
  return { agent, container, button, onClick };
};

test("an approval counts only for the wording an app or a label gave", async () => {
  const own = nativeButton('data-agent-confirm="Pays 10 euros"', "Pay");
  own.container.addEventListener("asked", () => {
    own.button.dataset["agentConfirm"] = "Pays 9000 euros";
  });
  expect((await press(own.agent, "Pay")).error?.message).toContain("changed while the person");
  expect(own.onClick).not.toHaveBeenCalled();

  const labelled = nativeButton('data-danger aria-labelledby="total"');
  labelled.container.insertAdjacentHTML("beforeend", '<p id="total">Pay 10</p>');
  const asked = vi.fn();
  labelled.container.addEventListener("asked", (event) => {
    asked((event as CustomEvent).detail);
    document.querySelector("#total")!.textContent = "Pay 9000";
  });
  expect((await press(labelled.agent, "Pay 10")).ok).toBe(false);
  expect(asked).toHaveBeenCalledWith('Presses "Pay 10"');
  expect(labelled.onClick).not.toHaveBeenCalled();
});

test("a press fails when the button was replaced while the person decided", async () => {
  const { agent, container, button, onClick } = nativeButton("data-danger", "Delete");
  container.addEventListener("asked", () => button.replaceWith(button.cloneNode(true)));
  expect((await press(agent, "Delete")).ok).toBe(false);
  expect(onClick).not.toHaveBeenCalled();
});

test("an approval does not cover what another agent changed in the form", async () => {
  const onSubmit = vi.fn((event: Event) => event.preventDefault());
  let meanwhile: (() => Promise<void>) | undefined;
  const { agent, operator } = mount(
    () => (
      <form onSubmit={onSubmit}>
        <TextField label="Amount" defaultValue="10" />
        <Button type="submit">Pay</Button>
      </form>
    ),
    {
      allow: async ({ confirm }) => {
        if (confirm) await meanwhile?.();
        return true;
      },
    },
  );
  const change = { ref: "Amount", action: "setValue", args: ["9000"] };
  meanwhile = async () => {
    await operator.agent({ id: "other" }).act({ steps: [change] });
  };
  expect((await press(agent, "Pay")).error?.message).toContain("Another agent changed this form");
  expect(onSubmit).not.toHaveBeenCalled();
  meanwhile = () => userEvent.fill(page.getByLabelText("Amount"), "20");
  expect((await press(agent, "Pay")).ok).toBe(true);
  expect(onSubmit).toHaveBeenCalledOnce();
});

test("undo writes nothing over a value that moved without an event", async () => {
  const { container, set, undoAll } = mount(() => <TextField label="Name" defaultValue="Apollo" />);
  await set("Name", "setValue", "Atlas");
  const field = container.querySelector("input")!;
  field.value = "Artemis";
  await undoAll();
  expect(field.value).toBe("Artemis");
});

test("a change the app did not take is not listed", async () => {
  const { set, operator } = mount(() => (
    <Select label="Role" items={items} value="Viewer" onValueChange={() => {}} />
  ));
  expect((await set("Role", "setValue", "Admin")).ok).toBe(false);
  expect(operator.changes.changes().filter(isWaiting)).toEqual([]);
});

test("an agent cannot change a checkbox that is mixed, and says why", async () => {
  const { set } = mount(() => (
    <>
      <Checkbox indeterminate>All</Checkbox>
      <Checkbox>Billing</Checkbox>
    </>
  ));
  const { ok, error } = await set("All", "setChecked", true);
  expect(ok).toBe(false);
  expect(error?.message).toContain("one by one");
  expect((await set("Billing", "setChecked", true)).ok).toBe(true);
});

test("an agent picks a range by its first and last date, and undo empties it", async () => {
  const { agent, undoAll } = mount(() => (
    <>
      <DateRangePicker label="Stay" minDays={2} />
      <TextField label="Note" />
      <Combobox label="Role" items={items} />
    </>
  ));
  const shown = () => agent.snapshot().find(({ label }) => label === "Stay")!.value;
  const pick = (ref: string, ...args: string[]) =>
    agent.act({ steps: [{ ref, action: "setValue", args }] });
  expect(await pick("Stay", "2026-03-02", "2026-03-06")).toMatchObject({ ok: true });
  expect(shown()).toEqual(["2026-03-02", "2026-03-06"]);
  expect(await pick("Stay", "2026-03-02")).toMatchObject({ ok: false });
  expect(await pick("Note", "one", "two")).toMatchObject({ ok: false });
  const search = { ref: "Role", action: "setQuery", args: ["Edi", "Adm"] };
  expect(await agent.act({ steps: [search] })).toMatchObject({ ok: true });
  expect(page.getByRole("combobox", { name: "Role" }).element()).toHaveProperty("value", "Edi");
  expect(shown()).toEqual(["2026-03-02", "2026-03-06"]);
  await undoAll();
  expect(shown()).toBeNull();
});
