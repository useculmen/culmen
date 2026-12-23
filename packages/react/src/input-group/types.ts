import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/input-group";
import type { ComponentPropsWithRef, ReactNode } from "react";
import type { FieldText } from "../field/types.ts";

type InputGroupSpecProps = SpecProps<typeof spec>;

export type InputGroupSize = NonNullable<InputGroupSpecProps["size"]>;

export interface InputGroupProps
  extends
    InputGroupSpecProps,
    FieldText,
    Omit<
      ComponentPropsWithRef<"input">,
      keyof InputGroupSpecProps | "value" | "defaultValue" | "children"
    > {
  start?: ReactNode;
  end?: ReactNode;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, details: ChangeDetails) => void;
}
