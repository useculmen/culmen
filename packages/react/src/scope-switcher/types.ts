import type { ChangeDetails, Scope, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/scope-switcher";
import type { ComponentPropsWithRef } from "react";

type ScopeSwitcherSpecProps = SpecProps<typeof spec>;

export type ScopeSwitcherSize = NonNullable<ScopeSwitcherSpecProps["size"]>;

export interface ScopeSwitcherProps
  extends
    ScopeSwitcherSpecProps,
    Omit<
      ComponentPropsWithRef<"button">,
      | keyof ScopeSwitcherSpecProps
      | "children"
      | "type"
      | "value"
      | "defaultValue"
      | "name"
      | "aria-label"
    > {
  label: string;
  scopes: readonly Scope[];
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  onValueChange?: ((value: string, details: ChangeDetails) => void) | undefined;
  createLabel?: string | undefined;
  onCreate?: (() => void) | undefined;
}

export interface ScopeListProps {
  anchor: HTMLElement;
  label: string;
  scopes: readonly Scope[];
  current: string | null;
  createLabel: string | undefined;
  open: boolean;
  onClose: () => void;
  onPick: (value: string, details: ChangeDetails) => void;
  onCreate: (() => void) | undefined;
}
