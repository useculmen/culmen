import type {
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarLink,
  ToolbarSeparator,
} from "@ui-sdk/react/toolbar";
import type { ComponentProps } from "react";
import type { ButtonPart } from "../button/types.ts";
import type { Classed } from "../classes.ts";

export type ToolbarRootProps = Classed<ComponentProps<typeof Toolbar>>;
export type ToolbarButtonProps = ButtonPart<ComponentProps<typeof ToolbarButton>>;
export type ToolbarLinkProps = Classed<ComponentProps<typeof ToolbarLink>>;
export type ToolbarGroupProps = Classed<ComponentProps<typeof ToolbarGroup>>;
export type ToolbarSeparatorProps = Classed<ComponentProps<typeof ToolbarSeparator>>;
