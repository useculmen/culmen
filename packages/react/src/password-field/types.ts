import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/password-field";
import type { PasswordInputControl, PasswordInputOptions } from "@ui-sdk/react/password-input";
import type { ComponentProps } from "react";
import type { FieldText } from "../field/types.ts";

type PasswordFieldSpecProps = SpecProps<typeof spec>;

export type PasswordFieldSize = NonNullable<PasswordFieldSpecProps["size"]>;

export interface PasswordFieldProps
  extends
    PasswordFieldSpecProps,
    FieldText,
    Omit<
      ComponentProps<typeof PasswordInputControl>,
      keyof PasswordFieldSpecProps | "className" | "render" | "onChange"
    > {
  className?: string | undefined;
  name?: string;
  form?: string;
  autoComplete?: NonNullable<PasswordInputOptions["autoComplete"]>;
  readOnly?: boolean;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, details: ChangeDetails) => void;
  visible?: boolean;
  defaultVisible?: boolean;
  onVisibleChange?: (visible: boolean, details: ChangeDetails) => void;
  toggleLabel?: string;
}
