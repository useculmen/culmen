import type { ChangeDetails, Signature, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/signature-pad";
import type { ComponentPropsWithRef } from "react";
import type { FieldText } from "../field/types.ts";

type SignaturePadSpecProps = SpecProps<typeof spec>;

export interface SignaturePadProps
  extends
    SignaturePadSpecProps,
    FieldText,
    Omit<
      ComponentPropsWithRef<"fieldset">,
      keyof SignaturePadSpecProps | "children" | "defaultValue"
    > {
  name?: string;
  value?: Signature | null;
  defaultValue?: Signature | null;
  onValueChange?: (value: Signature | null, details: ChangeDetails) => void;
}
