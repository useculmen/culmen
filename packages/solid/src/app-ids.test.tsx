import { appIdProps, describeAppIds } from "@culmen/conformance/app-ids";
import { render, type JSX } from "@solidjs/web";
import { flush } from "solid-js";
import { TextField } from "./text-field/index.ts";
import { CodeField } from "./code-field/index.ts";
import { TextArea } from "./text-area/index.ts";
import { InputGroup } from "./input-group/index.ts";
import { NumberField } from "./number-field/index.ts";
import { PasswordField } from "./password-field/index.ts";
import { PhoneField } from "./phone-field/index.ts";
import { OtpField } from "./otp-field/index.ts";
import { DatePicker } from "./date-picker/index.ts";
import { DateRangePicker } from "./date-range-picker/index.ts";
import { ColorPicker } from "./color-picker/index.ts";
import { Slider } from "./slider/index.ts";
import { NativeSelect } from "./native-select/index.ts";
import { Select } from "./select/index.ts";
import { Combobox } from "./combobox/index.ts";
import { Autocomplete } from "./autocomplete/index.ts";
import { TagsInput } from "./tags-input/index.ts";
import { Checkbox } from "./checkbox/index.ts";
import { CheckboxGroup } from "./checkbox-group/index.ts";
import { RadioGroup } from "./radio-group/index.ts";
import { FileUpload } from "./file-upload/index.ts";
import { RangeSlider } from "./range-slider/index.ts";
import { TimeField } from "./time-field/index.ts";
import { DateTimeField } from "./date-time-field/index.ts";
import { TreeSelect } from "./tree-select/index.ts";
import { RepeatField } from "./repeat-field/index.ts";
import { SegmentedControl } from "./segmented-control/index.ts";
import { Listbox } from "./listbox/index.ts";
import { SignaturePad } from "./signature-pad/index.ts";
import { Rating } from "./rating/index.ts";

const items = ["Work", "Home"];

const { label, ...checkboxProps } = appIdProps;

const show = (element: () => JSX.Element) => (container: HTMLElement) => {
  const dispose = render(element, container);
  flush();
  return dispose;
};

describeAppIds({
  TextField: show(() => <TextField {...appIdProps} />),
  CodeField: show(() => <CodeField {...appIdProps} />),
  TextArea: show(() => <TextArea {...appIdProps} />),
  InputGroup: show(() => <InputGroup {...appIdProps} />),
  NumberField: show(() => <NumberField {...appIdProps} />),
  PasswordField: show(() => <PasswordField {...appIdProps} />),
  PhoneField: show(() => (
    <PhoneField {...appIdProps} numbers={() => import("libphonenumber-js/min")} />
  )),
  OtpField: show(() => <OtpField {...appIdProps} length={4} />),
  DatePicker: show(() => <DatePicker {...appIdProps} />),
  DateRangePicker: show(() => <DateRangePicker {...appIdProps} />),
  ColorPicker: show(() => <ColorPicker {...appIdProps} />),
  Slider: show(() => <Slider {...appIdProps} />),
  NativeSelect: show(() => <NativeSelect {...appIdProps} items={items} />),
  Select: show(() => <Select {...appIdProps} items={items} />),
  Combobox: show(() => <Combobox {...appIdProps} items={items} />),
  Autocomplete: show(() => <Autocomplete {...appIdProps} items={items} />),
  TagsInput: show(() => <TagsInput {...appIdProps} />),
  Checkbox: show(() => <Checkbox {...checkboxProps}>{label}</Checkbox>),
  CheckboxGroup: show(() => <CheckboxGroup {...appIdProps} items={items} />),
  RadioGroup: show(() => <RadioGroup {...appIdProps} items={items} />),
  SegmentedControl: show(() => <SegmentedControl {...appIdProps} items={items} />),
  Listbox: show(() => <Listbox {...appIdProps} items={items} />),
  SignaturePad: show(() => <SignaturePad {...appIdProps} />),
  RangeSlider: show(() => <RangeSlider {...appIdProps} />),
  TimeField: show(() => <TimeField {...appIdProps} />),
  DateTimeField: show(() => <DateTimeField {...appIdProps} />),
  TreeSelect: show(() => <TreeSelect {...appIdProps} items={[{ value: "work", label: "Work" }]} />),
  RepeatField: show(() => <RepeatField {...appIdProps} />),
  FileUpload: show(() => <FileUpload {...appIdProps} />),
  Rating: show(() => <Rating {...appIdProps} />),
});
