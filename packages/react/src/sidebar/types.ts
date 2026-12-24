import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/sidebar";
import type { ComponentPropsWithRef, ReactNode } from "react";

export type { ActionMenuProps as SidebarItemMenuProps } from "../menu/types.ts";

type SidebarSpecProps = SpecProps<typeof spec>;

export type SidebarSide = NonNullable<SidebarSpecProps["side"]>;
export type SidebarVariant = NonNullable<SidebarSpecProps["variant"]>;
export type SidebarCollapsible = NonNullable<SidebarSpecProps["collapsible"]>;

export type SidebarFinalFocus = () => HTMLElement | null | undefined;

export interface SidebarState {
  open: boolean;
  setOpen: (open: boolean, details?: ChangeDetails) => void;
  narrow: boolean;
  openNarrow: boolean;
  setOpenNarrow: (open: boolean, finalFocus?: SidebarFinalFocus) => void;
  toggle: () => void;
}

export interface SidebarProviderProps extends ComponentPropsWithRef<"div"> {
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean, details: ChangeDetails) => void) | undefined;
  shortcut?: string | null | undefined;
}

export interface SidebarRootProps
  extends SidebarSpecProps, Omit<ComponentPropsWithRef<"nav">, keyof SidebarSpecProps> {}

export interface SidebarTriggerProps extends Omit<ComponentPropsWithRef<"button">, "children"> {
  label?: string | undefined;
}

export type SidebarRailProps = Omit<ComponentPropsWithRef<"button">, "children">;

export type SidebarPartProps = ComponentPropsWithRef<"div">;

export type SidebarMenuProps = ComponentPropsWithRef<"ul">;

export type SidebarMenuItemProps = ComponentPropsWithRef<"li">;

export type SidebarInsetProps = ComponentPropsWithRef<"main">;

export interface SidebarGroupProps extends SidebarPartProps {
  label?: ReactNode;
  actions?: ReactNode;
  collapsible?: boolean | undefined;
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean, details: ChangeDetails) => void) | undefined;
}

export interface SidebarEntryProps {
  icon?: ReactNode;
  badge?: ReactNode;
  unread?: boolean | undefined;
  tooltip?: string | undefined;
}

export interface SidebarLinkProps
  extends SidebarEntryProps, Omit<ComponentPropsWithRef<"a">, "aria-current"> {
  current?: boolean | undefined;
}

export interface SidebarButtonProps extends SidebarEntryProps, ComponentPropsWithRef<"button"> {}

export interface SidebarSelectionProps {
  active: boolean;
  value: readonly string[];
  onValueChange: (value: string[], details: ChangeDetails) => void;
  children?: ReactNode;
}

export interface SidebarSelectProps extends Omit<
  ComponentPropsWithRef<"input">,
  "type" | "value" | "checked" | "defaultChecked" | "children"
> {
  "aria-label": string;
  value: string;
}

export interface SidebarSection {
  id: string;
  label: string;
}

export interface SidebarSectionsProps<Section extends SidebarSection> extends Omit<
  SidebarPartProps,
  "children"
> {
  sections: readonly Section[];
  onOrderChange: (order: string[], details: ChangeDetails) => void;
  children: (section: Section) => ReactNode;
}
