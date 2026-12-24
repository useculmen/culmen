import type {
  Tree,
  TreeGroup,
  TreeItem,
  TreeItemCheckbox,
  TreeItemData,
  TreeItemIndicator,
  TreeItemLabel,
  TreeMode,
} from "@ui-sdk/react/tree";
import type { ComponentProps, ReactNode } from "react";
import type { Classed } from "../classes.ts";

export type { TreeItemData, TreeMode };

export type TreeRootProps<Mode extends TreeMode = "single"> = Classed<
  ComponentProps<typeof Tree<Mode>>
> & { renderLabel?: ((item: TreeItemData) => ReactNode) | undefined };
export type TreeItemProps = Classed<ComponentProps<typeof TreeItem>>;
export type TreeLabelProps = Classed<ComponentProps<typeof TreeItemLabel>>;
export type TreeIndicatorProps = Classed<ComponentProps<typeof TreeItemIndicator>>;
export type TreeCheckboxProps = Classed<ComponentProps<typeof TreeItemCheckbox>>;
export type TreeGroupProps = Classed<ComponentProps<typeof TreeGroup>>;
