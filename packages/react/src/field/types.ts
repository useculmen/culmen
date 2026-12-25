import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/field";
import type { ComponentPropsWithRef, ReactNode } from "react";

type FieldSpecProps = SpecProps<typeof spec>;

export interface FieldControlProps {
  readonly id: string;
  readonly "aria-labelledby": string;
  readonly "aria-describedby": string | undefined;
  readonly "aria-invalid": "true" | undefined;
  readonly required: boolean;
  readonly disabled: boolean;
}

export type FieldControlIds = Pick<ComponentPropsWithRef<"input">, "id" | "aria-describedby">;

export interface FieldText {
  label: ReactNode;
  description?: ReactNode;
  error?: ReactNode;
}

export interface FieldProps
  extends
    FieldSpecProps,
    FieldText,
    Omit<ComponentPropsWithRef<"div">, keyof FieldSpecProps | "children"> {
  control?: FieldControlIds | undefined;
  children: (control: FieldControlProps) => ReactNode;
}
