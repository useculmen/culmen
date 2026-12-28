import type { ComponentSpec } from "@culmen/core";
import { createOperator } from "@culmen/core/engines/bridge";
import { render, type JSX } from "@solidjs/web";
import { flush } from "solid-js";
import { expect, test } from "vitest";
import { Autocomplete } from "./autocomplete/autocomplete.tsx";
import { Button } from "./button/button.tsx";
import { Checkbox } from "./checkbox/checkbox.tsx";
import { CheckboxGroup } from "./checkbox-group/checkbox-group.tsx";
import { CopyButton } from "./copy-button/copy-button.tsx";
import { Combobox } from "./combobox/combobox.tsx";
import { DatePicker } from "./date-picker/date-picker.tsx";
import { DateRangePicker } from "./date-range-picker/date-range-picker.tsx";
import { FileUpload } from "./file-upload/file-upload.tsx";
import { IconButton } from "./icon-button/icon-button.tsx";
import { InlineEdit } from "./inline-edit/inline-edit.tsx";
import { InputGroup } from "./input-group/input-group.tsx";
import { Listbox } from "./listbox/listbox.tsx";
import { NativeSelect } from "./native-select/native-select.tsx";
import { NumberField } from "./number-field/number-field.tsx";
import { OtpField } from "./otp-field/otp-field.tsx";
import { PasswordField } from "./password-field/password-field.tsx";
import { PeriodPicker } from "./period-picker/period-picker.tsx";
import { RepeatField } from "./repeat-field/repeat-field.tsx";
import { RadioGroup } from "./radio-group/radio-group.tsx";
import { RangeSlider } from "./range-slider/range-slider.tsx";
import { ColorPicker } from "./color-picker/color-picker.tsx";
import { Rating } from "./rating/rating.tsx";
import { SegmentedControl } from "./segmented-control/segmented-control.tsx";
import { TagsInput } from "./tags-input/tags-input.tsx";
import { Select } from "./select/select.tsx";
import { Slider } from "./slider/slider.tsx";
import { Switch } from "./switch/switch.tsx";
import { CodeField } from "./code-field/code-field.tsx";
import { TextArea } from "./text-area/text-area.tsx";
import { TextField } from "./text-field/text-field.tsx";
import { TreeSelect } from "./tree-select/tree-select.tsx";
import { TimeField } from "./time-field/time-field.tsx";
import { Toggle } from "./toggle/toggle.tsx";
import { ToggleGroup } from "./toggle-group/toggle-group.tsx";

const specs = import.meta.glob<ComponentSpec>("../../core/src/specs/*.ts", {
  eager: true,
  import: "default",
});

const items = ["Viewer", "Editor"];

const views: Record<string, () => JSX.Element> = {
  button: () => <Button>Field</Button>,
  "icon-button": () => <IconButton icon="close" aria-label="Field" />,
  "copy-button": () => <CopyButton value="x" label="Field" />,
  toggle: () => <Toggle>Field</Toggle>,
  "toggle-group": () => (
    <ToggleGroup aria-label="Field">
      <Toggle value="a">A</Toggle>
      <Toggle value="b">B</Toggle>
    </ToggleGroup>
  ),
  checkbox: () => <Checkbox>Field</Checkbox>,
  "checkbox-group": () => <CheckboxGroup label="Fields" items={["Field"]} />,
  switch: () => <Switch>Field</Switch>,
  "radio-group": () => <RadioGroup label="Field" items={items} />,
  "segmented-control": () => <SegmentedControl label="Field" items={items} />,
  rating: () => <Rating label="Field" />,
  "tags-input": () => <TagsInput label="Field" />,
  "color-picker": () => <ColorPicker label="Field" />,
  "text-field": () => <TextField label="Field" />,
  "inline-edit": () => <InlineEdit label="Field" defaultEditing />,
  "code-field": () => <CodeField label="Field" />,
  "text-area": () => <TextArea label="Field" />,
  "input-group": () => <InputGroup label="Field" />,
  "password-field": () => <PasswordField label="Field" />,
  "native-select": () => <NativeSelect label="Field" items={items} />,
  "number-field": () => <NumberField label="Field" />,
  "otp-field": () => <OtpField label="Field" />,
  slider: () => <Slider label="Field" />,
  "range-slider": () => <RangeSlider label="Field" />,
  listbox: () => <Listbox label="Field" items={items} />,
  select: () => <Select label="Field" items={items} />,
  "tree-select": () => (
    <TreeSelect label="Field" items={items.map((item) => ({ value: item, label: item }))} />
  ),
  autocomplete: () => <Autocomplete label="Field" items={items} />,
  combobox: () => <Combobox label="Field" items={items} />,
  "date-picker": () => <DatePicker label="Field" />,
  "date-range-picker": () => <DateRangePicker label="Field" />,
  "period-picker": () => <PeriodPicker label="Field" />,
  "repeat-field": () => <RepeatField label="Field" />,
  "time-field": () => <TimeField label="Field" />,
  "file-upload": () => <FileUpload label="Field" />,
};

const notInSpec: Record<string, readonly string[]> = {
  "file-upload": ["setValue", "addFiles", "removeFile", "open"],
};

test.each(Object.entries(views))("agents can do what the %s spec says", (name, view) => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = render(view, container);
  flush();
  const operator = createOperator();
  const found = operator
    .agent({ id: "planner" })
    .snapshot()
    .filter(({ offPage }) => !offPage);
  operator.destroy();
  dispose();
  container.remove();
  const offered = found
    .filter(({ label }) => /Field|Minimum/.test(label ?? ""))
    .flatMap(({ actions }) => actions);
  const listed = Object.keys(specs[`../../core/src/specs/${name}.ts`]!.actions ?? {});
  expect([...new Set(offered)].toSorted()).toEqual(
    [...listed, ...(notInSpec[name] ?? [])].toSorted(),
  );
});
