import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/menu";
import type { IconSource } from "@culmen/icons";
import type {
  MenuCheckboxItem,
  MenuContent,
  MenuContextTrigger,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuProps,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import type { ComponentProps } from "react";
import type { ButtonPart } from "../button/types.ts";
import type { Classed } from "../classes.ts";
import type { IconButtonProps } from "../icon-button/types.ts";

type MenuSpecProps = SpecProps<typeof spec>;

export type MenuSide = NonNullable<MenuSpecProps["side"]>;
export type MenuAlign = NonNullable<MenuSpecProps["align"]>;

export type MenuRootProps = MenuProps;

export interface MenuContentProps
  extends
    MenuSpecProps,
    Omit<ComponentProps<typeof MenuContent>, "className" | "render" | "side" | "align"> {
  className?: string | undefined;
}

export type MenuTriggerProps = ButtonPart<ComponentProps<typeof MenuTrigger>>;

export type MenuItemProps = Classed<ComponentProps<typeof MenuItem>> & { icon?: IconSource };
export type MenuSubProps = ComponentProps<typeof MenuSub>;
export type MenuSubTriggerProps = Classed<ComponentProps<typeof MenuSubTrigger>> & {
  icon?: IconSource;
};
export type MenuRadioGroupProps<T extends string = string> = Classed<
  ComponentProps<typeof MenuRadioGroup<T>>
>;
export type MenuContextTriggerProps = Classed<ComponentProps<typeof MenuContextTrigger>>;
export type MenuCheckboxItemProps = Classed<ComponentProps<typeof MenuCheckboxItem>>;
export type MenuRadioItemProps = Classed<ComponentProps<typeof MenuRadioItem>>;
export type MenuSubContentProps = Classed<ComponentProps<typeof MenuSubContent>>;
export type MenuGroupProps = Classed<ComponentProps<typeof MenuGroup>>;
export type MenuGroupLabelProps = Classed<ComponentProps<typeof MenuGroupLabel>>;
export type MenuSeparatorProps = Classed<ComponentProps<typeof MenuSeparator>>;

export interface MenuAction {
  id: string;
  label: string;
  icon?: IconSource | undefined;
  disabled?: boolean | undefined;
  keys?: string | undefined;
  onSelect: (event: Event, button: HTMLButtonElement) => void;
}

export type ActionMenuProps = Omit<IconButtonProps, "icon" | "onClick" | "ref"> & {
  icon?: IconSource;
  align?: MenuAlign;
  items: readonly MenuAction[];
};

export interface ActionListProps {
  anchor: HTMLButtonElement;
  label: string;
  align: MenuAlign;
  items: readonly MenuAction[];
  focus: "first" | "last" | "popup" | null;
  onClose: () => void;
}
