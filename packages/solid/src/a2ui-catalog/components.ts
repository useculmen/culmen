import type { ComponentSpec } from "@culmen/core";

interface Entry {
  readonly slots?: readonly string[];
  readonly load: () => Promise<readonly [{ readonly default: ComponentSpec }, object]>;
}

export const culmenComponents: Readonly<Record<string, Entry>> = {
  Checkbox: {
    load: () =>
      Promise.all([import("@culmen/core/specs/checkbox"), import("../checkbox/checkbox.tsx")]),
  },
  Combobox: {
    load: () =>
      Promise.all([import("@culmen/core/specs/combobox"), import("../combobox/combobox.tsx")]),
  },
  DatePicker: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/date-picker"),
        import("../date-picker/date-picker.tsx"),
      ]),
  },
  DateRangePicker: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/date-range-picker"),
        import("../date-range-picker/date-range-picker.tsx"),
      ]),
  },
  InputGroup: {
    slots: ["start", "end"],
    load: () =>
      Promise.all([
        import("@culmen/core/specs/input-group"),
        import("../input-group/input-group.tsx"),
      ]),
  },
  NativeSelect: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/native-select"),
        import("../native-select/native-select.tsx"),
      ]),
  },
  NumberField: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/number-field"),
        import("../number-field/number-field.tsx"),
      ]),
  },
  OtpField: {
    load: () =>
      Promise.all([import("@culmen/core/specs/otp-field"), import("../otp-field/otp-field.tsx")]),
  },
  PasswordField: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/password-field"),
        import("../password-field/password-field.tsx"),
      ]),
  },
  RadioGroup: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/radio-group"),
        import("../radio-group/radio-group.tsx"),
      ]),
  },
  RangeSlider: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/range-slider"),
        import("../range-slider/range-slider.tsx"),
      ]),
  },
  Select: {
    load: () => Promise.all([import("@culmen/core/specs/select"), import("../select/select.tsx")]),
  },
  Slider: {
    load: () => Promise.all([import("@culmen/core/specs/slider"), import("../slider/slider.tsx")]),
  },
  Switch: {
    load: () => Promise.all([import("@culmen/core/specs/switch"), import("../switch/switch.tsx")]),
  },
  TextArea: {
    load: () =>
      Promise.all([import("@culmen/core/specs/text-area"), import("../text-area/text-area.tsx")]),
  },
  TextField: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/text-field"),
        import("../text-field/text-field.tsx"),
      ]),
  },
  TimeField: {
    load: () =>
      Promise.all([
        import("@culmen/core/specs/time-field"),
        import("../time-field/time-field.tsx"),
      ]),
  },
  Timeline: {
    load: () =>
      Promise.all([import("@culmen/core/specs/timeline"), import("../timeline/timeline.tsx")]),
  },
  Button: {
    load: () => Promise.all([import("@culmen/core/specs/button"), import("../button/button.tsx")]),
  },
  Toggle: {
    load: () => Promise.all([import("@culmen/core/specs/toggle"), import("../toggle/toggle.tsx")]),
  },
};
