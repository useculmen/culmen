import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/field-list";
import type { ComponentPropsWithRef, ReactNode } from "react";

type FieldListSpecProps = SpecProps<typeof spec>;

export interface FieldListProps
  extends
    FieldListSpecProps,
    Omit<ComponentPropsWithRef<"fieldset">, keyof FieldListSpecProps | "children"> {
  label: string;
  description?: ReactNode;
  error?: string | undefined;
  rows: readonly string[];
  rowLabel: (index: number) => string;
  addLabel: string;
  min?: number;
  max?: number;
  onAdd: () => void;
  onRemove: (id: string) => void;
  onMove: (id: string, to: number) => void;
  children: (id: string, index: number) => ReactNode;
}
