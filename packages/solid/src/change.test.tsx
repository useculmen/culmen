import {
  changeActions,
  describeChanges,
  describeTextRefusal,
  pressTargets,
  shownState,
} from "@culmen/conformance/change";
import { a2uiSurfaceFixture } from "@culmen/conformance/a2ui-fixtures";
import type { ChangeDetails } from "@culmen/core";
import type { A2uiValue } from "@culmen/core/adapters/a2ui";
import { render, type JSX } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { A2uiSurface } from "./a2ui-surface/a2ui-surface.tsx";
import { Branch } from "./branch/branch.tsx";
import { Checkbox } from "./checkbox/checkbox.tsx";
import { Combobox } from "./combobox/combobox.tsx";
import { DataTable, type DataTableProps } from "./data-table/data-table.tsx";
import { FilterBar } from "./filter-bar/filter-bar.tsx";
import { InputGroup } from "./input-group/input-group.tsx";
import { NativeSelect } from "./native-select/native-select.tsx";
import { NumberField } from "./number-field/number-field.tsx";
import { OtpField } from "./otp-field/otp-field.tsx";
import { PasswordField } from "./password-field/password-field.tsx";
import { PromptEditor } from "./prompt-editor/prompt-editor.tsx";
import { PromptInput } from "./prompt-input/prompt-input.tsx";
import { RadioGroup } from "./radio-group/radio-group.tsx";
import { RangeSlider } from "./range-slider/range-slider.tsx";
import { Reasoning } from "./reasoning/reasoning.tsx";
import { Select } from "./select/select.tsx";
import { Sidebar } from "./sidebar/sidebar.tsx";
import { Slider } from "./slider/slider.tsx";
import { Switch } from "./switch/switch.tsx";
import { TextArea } from "./text-area/text-area.tsx";
import { TextField } from "./text-field/text-field.tsx";

type OnChange = (value: unknown, details: ChangeDetails) => void;

const view = (element: (onChange: OnChange) => JSX.Element) => ({
  render: (onChange: OnChange, container: HTMLElement) => {
    const dispose = render(() => element(onChange), container);
    flush();
    return dispose;
  },
});

const { type, toggle, pickLastRadio, pickLast, arrowUp, pickNext, disclose, pressLastButton } =
  changeActions;
const { value, checked, open, text } = shownState;
const items = ["Viewer", "Editor", "Admin"];
const typed = { reason: "input-change", source: "keyboard", act: type, shown: value } as const;
const stepped = { ...typed, act: arrowUp } as const;
const pressed = {
  reason: "press",
  source: "mouse",
  act: toggle,
  shown: checked,
  press: pressTargets.input,
} as const;

const agentForm = (component: string, initial: A2uiValue, onChange: OnChange) => {
  const [data, setData] = createSignal<A2uiValue>({ value: initial });
  return (
    <A2uiSurface
      surface={{
        ...a2uiSurfaceFixture,
        data: data(),
        components: {
          root: { id: "root", component, label: "Name", value: { "@path": "/value" } },
        },
      }}
      onDataChange={(_path, next, details) => {
        onChange(next, details);
        if (!details.canceled) setData({ value: next });
      }}
    />
  );
};
const people = ["Ada", "Alan", "Grace", "Edsger"].map((name) => ({ name }));
const roster = (props: Partial<DataTableProps<{ name: string }>>) => (
  <DataTable
    caption="People"
    data={people}
    columns={[{ key: "name", header: "Name", sortable: true }]}
    getRowId={(person) => person.name}
    defaultPageSize={2}
    {...props}
  />
);
const sortButton = (container: HTMLElement) =>
  container.querySelector<HTMLElement>(".culmen-data-table__sort")!;
const pressSort = (container: HTMLElement) => userEvent.click(sortButton(container));
const clearButton = (container: HTMLElement) =>
  container.querySelector<HTMLElement>(".culmen-data-table__bulk-clear")!;
const table = { source: "mouse", shown: text } as const;

describeChanges([
  {
    name: "TextField",
    ...typed,
    ...view((change) => <TextField label="Name" defaultValue="Ada" onValueChange={change} />),
  },
  {
    name: "Controlled TextField",
    ...typed,
    ...view((change) => <TextField label="Name" value="Ada" onValueChange={change} />),
  },
  {
    name: "A2uiSurface text field",
    ...typed,
    ...view((change) => agentForm("TextField", "Ada", change)),
  },
  {
    name: "A2uiSurface checkbox",
    ...pressed,
    ...view((change) => agentForm("CheckBox", true, change)),
  },
  {
    name: "PasswordField",
    ...typed,
    ...view((change) => (
      <PasswordField label="Password" defaultValue="Ada" onValueChange={change} />
    )),
  },
  {
    name: "PasswordField visibility",
    reason: "toggle-press",
    source: "mouse",
    act: pressLastButton,
    press: pressTargets.button,
    shown: (container) => container.querySelector("input")!.type,
    ...view((change) => <PasswordField label="Password" onVisibleChange={change} />),
  },
  {
    name: "TextArea",
    ...typed,
    ...view((change) => <TextArea label="Notes" defaultValue="Ada" onValueChange={change} />),
  },
  {
    name: "InputGroup",
    ...typed,
    ...view((change) => <InputGroup label="Site" defaultValue="ada" onValueChange={change} />),
  },
  {
    name: "PromptInput",
    ...typed,
    ...view((change) => (
      <PromptInput
        aria-label="Prompt"
        submitLabel="Send"
        defaultValue="Ada"
        onValueChange={change}
      />
    )),
  },
  {
    name: "PromptEditor",
    ...typed,
    shown: text,
    ...view((change) => (
      <PromptEditor
        aria-label="Prompt"
        submitLabel="Send"
        defaultValue={["Ada"]}
        onValueChange={change}
      />
    )),
  },
  {
    name: "OtpField",
    ...typed,
    ...view((change) => <OtpField label="Code" defaultValue="1" onValueChange={change} />),
  },
  {
    name: "NumberField",
    ...typed,
    reason: "step-key",
    act: arrowUp,
    ...view((change) => <NumberField label="Seats" defaultValue={2} onValueChange={change} />),
  },
  {
    name: "Slider",
    ...stepped,
    ...view((change) => <Slider label="Volume" defaultValue={20} onValueChange={change} />),
  },
  {
    name: "RangeSlider",
    ...stepped,
    ...view((change) => (
      <RangeSlider label="Price" defaultValue={[20, 80]} onValueChange={change} />
    )),
  },
  {
    name: "Checkbox",
    ...pressed,
    ...view((change) => <Checkbox onCheckedChange={change}>Agree</Checkbox>),
  },
  {
    name: "Switch",
    ...pressed,
    ...view((change) => <Switch onCheckedChange={change}>Alerts</Switch>),
  },
  {
    name: "RadioGroup",
    ...pressed,
    reason: "item-press",
    act: pickLastRadio,
    ...view((change) => (
      <RadioGroup label="Role" items={items} defaultValue="Viewer" onValueChange={change} />
    )),
  },
  {
    name: "Empty controlled RadioGroup",
    ...pressed,
    reason: "item-press",
    act: pickLastRadio,
    ...view((change) => {
      const [role, setRole] = createSignal<string | null>(null);
      return (
        <RadioGroup
          label="Role"
          items={items}
          value={role()}
          onValueChange={(next, details) => {
            change(next, details);
            if (!details.canceled) setRole(next);
          }}
        />
      );
    }),
  },
  {
    name: "NumberField button",
    reason: "increment-press",
    source: "mouse",
    act: pressLastButton,
    press: pressTargets.button,
    shown: value,
    ...view((change) => <NumberField label="Seats" defaultValue={2} onValueChange={change} />),
  },
  {
    name: "NativeSelect",
    reason: "item-press",
    source: "keyboard",
    act: pickLast,
    shown: value,
    ...view((change) => (
      <NativeSelect label="Role" items={items} defaultValue="Viewer" onValueChange={change} />
    )),
  },
  {
    name: "Select",
    reason: "item-press",
    source: "keyboard",
    act: pickNext,
    shown: (container) => container.querySelector('[role="combobox"]')!.textContent,
    ...view((change) => (
      <Select label="Role" items={items} defaultValue="Viewer" onValueChange={change} />
    )),
  },
  {
    name: "Combobox",
    reason: "item-press",
    source: "keyboard",
    act: pickNext,
    shown: value,
    ...view((change) => (
      <Combobox label="Role" items={items} defaultValue="Viewer" onValueChange={change} />
    )),
  },
  {
    name: "Reasoning",
    reason: "trigger-press",
    source: "mouse",
    act: disclose,
    press: pressTargets.summary,
    shown: open,
    ...view((change) => <Reasoning onOpenChange={change}>Because</Reasoning>),
  },
  {
    name: "Branch",
    reason: "next-press",
    source: "mouse",
    act: pressLastButton,
    press: pressTargets.button,
    shown: text,
    ...view((change) => <Branch total={5} onValueChange={change} />),
  },
  {
    name: "FilterBar",
    reason: "clear-press",
    source: "mouse",
    act: pressLastButton,
    press: pressTargets.button,
    shown: text,
    ...view((change) => (
      <FilterBar
        fields={[{ key: "role", label: "Role", options: items }]}
        defaultFilters={[{ key: "role", operator: "is", values: ["Viewer"] }]}
        onFiltersChange={change}
      />
    )),
  },
  {
    ...table,
    name: "DataTable sort",
    reason: "sort-press",
    act: pressSort,
    press: sortButton,
    shown: (container) => container.querySelector("th")!.ariaSort,
    ...view((change) => roster({ onSortChange: change })),
  },
  {
    ...table,
    name: "DataTable row",
    reason: "row-press",
    act: pickLastRadio,
    press: pressTargets.input,
    shown: checked,
    ...view((change) => roster({ selectable: true, onSelectionChange: change })),
  },
  {
    ...table,
    name: "DataTable select all",
    reason: "select-all-press",
    act: toggle,
    press: (container) => container.querySelector("input")!,
    shown: checked,
    ...view((change) => roster({ selectable: true, onSelectionChange: change })),
  },
  {
    ...table,
    name: "DataTable clear selection",
    reason: "clear-press",
    act: (container) => userEvent.click(clearButton(container)),
    press: clearButton,
    shown: checked,
    ...view((change) =>
      roster({
        selectable: true,
        defaultSelection: ["Ada"],
        bulkActions: () => <span>Actions</span>,
        onSelectionChange: change,
      }),
    ),
  },
  {
    ...table,
    name: "DataTable page",
    reason: "next-press",
    act: pressLastButton,
    press: pressTargets.button,
    ...view((change) => roster({ onPageChange: change })),
  },
  {
    ...table,
    name: "DataTable page size",
    reason: "item-press",
    source: "keyboard",
    act: pickLast,
    ...view((change) => roster({ pageSizes: [2, 4], onPageSizeChange: change })),
  },
  {
    name: "Sidebar",
    reason: "trigger-press",
    source: "mouse",
    act: pressLastButton,
    press: pressTargets.button,
    shown: (container) => container.querySelector("button")!.getAttribute("aria-expanded"),
    ...view((change) => (
      <Sidebar.Provider onOpenChange={change}>
        <Sidebar.Trigger />
      </Sidebar.Provider>
    )),
  },
]);

describeTextRefusal(
  "TextField",
  view((change) => <TextField label="Code" defaultValue="1234" onValueChange={change} />).render,
);

describeTextRefusal(
  "PromptInput",
  view((change) => (
    <PromptInput
      aria-label="Prompt"
      submitLabel="Send"
      defaultValue="1234"
      onValueChange={change}
    />
  )).render,
);

test("a refusal after a form reset keeps what the reset chose", async () => {
  let refuse = false;
  const form = document.body.appendChild(document.createElement("form"));
  const dispose = render(
    () => (
      <NativeSelect
        label="Role"
        items={items}
        onValueChange={(_value, details) => refuse && details.cancel()}
      />
    ),
    form,
  );
  flush();
  const select = form.querySelector("select")!;
  await userEvent.selectOptions(select, "Editor");
  form.reset();
  await expect.poll(() => select.value).toBe("Viewer");
  await new Promise((resolve) => setTimeout(resolve));
  refuse = true;
  await userEvent.selectOptions(select, "Admin");
  expect(select.value).toBe("Viewer");
  dispose();
  form.remove();
});
