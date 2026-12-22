import type { JSX } from "@solidjs/web";
import type { ChildComponent, ComponentSpec, DataValues } from "@culmen/core";
import type textField from "@culmen/core/specs/text-field";
import type textArea from "@culmen/core/specs/text-area";
import type inputGroup from "@culmen/core/specs/input-group";
import type select from "@culmen/core/specs/select";
import type nativeSelect from "@culmen/core/specs/native-select";
import type combobox from "@culmen/core/specs/combobox";
import type numberField from "@culmen/core/specs/number-field";
import type otpField from "@culmen/core/specs/otp-field";
import type slider from "@culmen/core/specs/slider";
import type rangeSlider from "@culmen/core/specs/range-slider";
import type checkbox from "@culmen/core/specs/checkbox";
import type switchSpec from "@culmen/core/specs/switch";
import type passwordField from "@culmen/core/specs/password-field";
import type radioGroup from "@culmen/core/specs/radio-group";
import type datePicker from "@culmen/core/specs/date-picker";
import type dateRangePicker from "@culmen/core/specs/date-range-picker";
import type timeField from "@culmen/core/specs/time-field";
import type fileUpload from "@culmen/core/specs/file-upload";
import type { TextFieldProps } from "./text-field/text-field.tsx";
import type { TextAreaProps } from "./text-area/text-area.tsx";
import type { InputGroupProps } from "./input-group/input-group.tsx";
import type { SelectProps } from "./select/select.tsx";
import type { NativeSelectProps } from "./native-select/native-select.tsx";
import type { ComboboxProps } from "./combobox/combobox.tsx";
import type { NumberFieldProps } from "./number-field/number-field.tsx";
import type { OtpFieldProps } from "./otp-field/otp-field.tsx";
import type { SliderProps } from "./slider/slider.tsx";
import type { RangeSliderProps } from "./range-slider/range-slider.tsx";
import type { CheckboxProps } from "./checkbox/checkbox.tsx";
import type { SwitchProps } from "./switch/switch.tsx";
import type { PasswordFieldProps } from "./password-field/password-field.tsx";
import type { RadioGroupProps } from "./radio-group/radio-group.tsx";
import type { DatePickerProps } from "./date-picker/date-picker.tsx";
import type { DateRangePickerProps } from "./date-range-picker/date-range-picker.tsx";
import type { TimeFieldProps } from "./time-field/time-field.tsx";
import type { FileUploadProps } from "./file-upload/file-upload.tsx";

type Rendered<T> = T extends ChildComponent
  ? JSX.Element
  : T extends object
    ? { [K in keyof T]: Rendered<T[K]> }
    : T;

type Data<S extends ComponentSpec> = Rendered<DataValues<NonNullable<S["data"]>>>;

type RequiredKeys<T> = {
  [K in keyof T]-?: Record<never, never> extends Pick<T, K> ? never : K;
}[keyof T];

type Matches<S extends ComponentSpec, Props> = [Exclude<keyof Data<S>, keyof Props>] extends [never]
  ? Data<S> extends Pick<Props, keyof Data<S> & keyof Props>
    ? [RequiredKeys<Props>] extends [RequiredKeys<Data<S>>]
      ? true
      : { missing: Exclude<RequiredKeys<Props>, RequiredKeys<Data<S>>> }
    : "a value the spec allows does not fit the prop"
  : { unknown: Exclude<keyof Data<S>, keyof Props> };

type All<T extends Record<string, true>> = T;

export type SpecDataMatchesProps = All<{
  TextField: Matches<typeof textField, TextFieldProps>;
  TextArea: Matches<typeof textArea, TextAreaProps>;
  InputGroup: Matches<typeof inputGroup, InputGroupProps>;
  Select: Matches<typeof select, SelectProps<boolean>>;
  NativeSelect: Matches<typeof nativeSelect, NativeSelectProps>;
  Combobox: Matches<typeof combobox, ComboboxProps<boolean>>;
  NumberField: Matches<typeof numberField, NumberFieldProps>;
  OtpField: Matches<typeof otpField, OtpFieldProps>;
  Slider: Matches<typeof slider, SliderProps>;
  RangeSlider: Matches<typeof rangeSlider, RangeSliderProps>;
  Checkbox: Matches<typeof checkbox, CheckboxProps>;
  Switch: Matches<typeof switchSpec, SwitchProps>;
  PasswordField: Matches<typeof passwordField, PasswordFieldProps>;
  RadioGroup: Matches<typeof radioGroup, RadioGroupProps>;
  DatePicker: Matches<typeof datePicker, DatePickerProps>;
  DateRangePicker: Matches<typeof dateRangePicker, DateRangePickerProps>;
  TimeField: Matches<typeof timeField, TimeFieldProps>;
  FileUpload: Matches<typeof fileUpload, FileUploadProps>;
}>;
