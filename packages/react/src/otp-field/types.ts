import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/otp-field";
import type { OTPInput } from "@ui-sdk/react/otp-input";
import type { ComponentProps } from "react";
import type { FieldText } from "../field/types.ts";

type OtpFieldSpecProps = SpecProps<typeof spec>;

export type OtpFieldSize = NonNullable<OtpFieldSpecProps["size"]>;

export interface OtpFieldProps
  extends
    OtpFieldSpecProps,
    FieldText,
    Omit<
      ComponentProps<typeof OTPInput>,
      | keyof OtpFieldSpecProps
      | "className"
      | "render"
      | "children"
      | "maxLength"
      | "value"
      | "defaultValue"
      | "onValueChange"
      | "onComplete"
    > {
  className?: string | undefined;
  length?: number;
  groupSize?: number;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, details: ChangeDetails) => void;
  onComplete?: (value: string) => void;
}
