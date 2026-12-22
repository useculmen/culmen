import type { AllMatch, Controls, DataMatches } from "@culmen/conformance/spec-data";
import type { ComponentSpec } from "@culmen/core";
import type button from "@culmen/core/specs/button";
import type checkbox from "@culmen/core/specs/checkbox";
import type dialog from "@culmen/core/specs/dialog";
import type iconButton from "@culmen/core/specs/icon-button";
import type select from "@culmen/core/specs/select";
import type textField from "@culmen/core/specs/text-field";
import type { ReactNode } from "react";
import type { ButtonProps } from "./button/types.ts";
import type { CheckboxProps } from "./checkbox/types.ts";
import type { DialogRootProps } from "./dialog/types.ts";
import type { IconButtonProps } from "./icon-button/types.ts";
import type { SelectProps } from "./select/types.ts";
import type { TextFieldProps } from "./text-field/types.ts";

type Matches<S extends ComponentSpec, Props> = DataMatches<S, Props, ReactNode>;

export type SpecDataMatchesProps = AllMatch<{
  Button: Matches<typeof button, ButtonProps>;
  Checkbox: Matches<typeof checkbox, CheckboxProps>;
  IconButton: Matches<typeof iconButton, IconButtonProps>;
  Select: Matches<typeof select, SelectProps<boolean>>;
  TextField: Matches<typeof textField, TextFieldProps>;
}>;

export type SpecStateMatchesProps = AllMatch<{
  Checkbox: Controls<typeof checkbox, CheckboxProps>;
  Dialog: Controls<typeof dialog, DialogRootProps>;
  Select: Controls<typeof select, SelectProps<boolean>>;
  TextField: Controls<typeof textField, TextFieldProps>;
}>;
