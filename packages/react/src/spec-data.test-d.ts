import type { AllMatch, Controls, DataMatches } from "@culmen/conformance/spec-data";
import type { ComponentSpec } from "@culmen/core";
import type alertDialog from "@culmen/core/specs/alert-dialog";
import type button from "@culmen/core/specs/button";
import type checkbox from "@culmen/core/specs/checkbox";
import type dialog from "@culmen/core/specs/dialog";
import type drawer from "@culmen/core/specs/drawer";
import type iconButton from "@culmen/core/specs/icon-button";
import type link from "@culmen/core/specs/link";
import type popover from "@culmen/core/specs/popover";
import type select from "@culmen/core/specs/select";
import type textField from "@culmen/core/specs/text-field";
import type toggleGroup from "@culmen/core/specs/toggle-group";
import type toggle from "@culmen/core/specs/toggle";
import type { ReactNode } from "react";
import type { AlertDialogRootProps } from "./alert-dialog/types.ts";
import type { ButtonProps } from "./button/types.ts";
import type { CheckboxProps } from "./checkbox/types.ts";
import type { DialogRootProps } from "./dialog/types.ts";
import type { DrawerRootProps } from "./drawer/types.ts";
import type { IconButtonProps } from "./icon-button/types.ts";
import type { LinkProps } from "./link/types.ts";
import type { PopoverRootProps } from "./popover/types.ts";
import type { SelectProps } from "./select/types.ts";
import type { TextFieldProps } from "./text-field/types.ts";
import type { ToggleGroupProps } from "./toggle-group/types.ts";
import type { ToggleProps } from "./toggle/types.ts";

type Matches<S extends ComponentSpec, Props> = DataMatches<S, Props, ReactNode>;

export type SpecDataMatchesProps = AllMatch<{
  Button: Matches<typeof button, ButtonProps>;
  Checkbox: Matches<typeof checkbox, CheckboxProps>;
  IconButton: Matches<typeof iconButton, IconButtonProps>;
  Link: Matches<typeof link, LinkProps>;
  Select: Matches<typeof select, SelectProps<boolean>>;
  TextField: Matches<typeof textField, TextFieldProps>;
  Toggle: Matches<typeof toggle, ToggleProps>;
  ToggleGroup: Matches<typeof toggleGroup, ToggleGroupProps>;
}>;

export type SpecStateMatchesProps = AllMatch<{
  AlertDialog: Controls<typeof alertDialog, AlertDialogRootProps>;
  Checkbox: Controls<typeof checkbox, CheckboxProps>;
  Dialog: Controls<typeof dialog, DialogRootProps>;
  Drawer: Controls<typeof drawer, DrawerRootProps>;
  Popover: Controls<typeof popover, PopoverRootProps>;
  Select: Controls<typeof select, SelectProps<boolean>>;
  TextField: Controls<typeof textField, TextFieldProps>;
  ToggleGroup: Controls<typeof toggleGroup, ToggleGroupProps>;
}>;
