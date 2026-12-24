"use client";

import { attributeChange } from "@culmen/core";
import {
  Tree as UiTree,
  TreeGroup as UiTreeGroup,
  TreeItem as UiTreeItem,
  TreeItemCheckbox as UiTreeItemCheckbox,
  TreeItemIndicator as UiTreeItemIndicator,
  TreeItemLabel as UiTreeItemLabel,
} from "@ui-sdk/react/tree";
import type { ReactNode } from "react";
import { classes } from "../classes.ts";
import type {
  TreeCheckboxProps,
  TreeGroupProps,
  TreeIndicatorProps,
  TreeItemData,
  TreeItemProps,
  TreeLabelProps,
  TreeMode,
  TreeRootProps,
} from "./types.ts";

export function Item({ className, ...rest }: TreeItemProps) {
  return <UiTreeItem {...rest} className={classes("culmen-tree__item", className)} />;
}

export function Label({ className, ...rest }: TreeLabelProps) {
  return <UiTreeItemLabel {...rest} className={classes("culmen-tree__label", className)} />;
}

export function Indicator({ className, ...rest }: TreeIndicatorProps) {
  return <UiTreeItemIndicator {...rest} className={classes("culmen-tree__indicator", className)} />;
}

export function Checkbox({ className, ...rest }: TreeCheckboxProps) {
  return <UiTreeItemCheckbox {...rest} className={classes("culmen-tree__checkbox", className)} />;
}

export function Group({ className, ...rest }: TreeGroupProps) {
  return <UiTreeGroup {...rest} className={classes("culmen-tree__group", className)} />;
}

function Rows({
  items,
  checkable,
  renderLabel,
}: {
  items: readonly TreeItemData[];
  checkable: boolean;
  renderLabel: ((item: TreeItemData) => ReactNode) | undefined;
}) {
  return (
    <>
      {items.map((item) => (
        <Item
          key={item.value}
          value={item.value}
          branch={item.children !== undefined}
          disabled={item.disabled ?? false}
        >
          <Label>
            {item.children && <Indicator />}
            {checkable && <Checkbox />}
            <span className="culmen-tree__text">{renderLabel?.(item) ?? item.label}</span>
          </Label>
          {item.children && (
            <Group>
              <Rows items={item.children} checkable={checkable} renderLabel={renderLabel} />
            </Group>
          )}
        </Item>
      ))}
    </>
  );
}

export function Root<Mode extends TreeMode = "single">({
  className,
  children,
  renderLabel,
  onValueChange,
  onCheckedChange,
  onExpandedChange,
  ...rest
}: TreeRootProps<Mode>) {
  const { items = [], checkable = false } = rest;
  return (
    <UiTree<Mode>
      {...(rest as TreeRootProps<Mode>)}
      className={classes("culmen-tree", className)}
      onValueChange={(value, details) => onValueChange?.(value, attributeChange(details))}
      onCheckedChange={(checked, details) => onCheckedChange?.(checked, attributeChange(details))}
      onExpandedChange={(expanded, details) =>
        onExpandedChange?.(expanded, attributeChange(details))
      }
    >
      {children ?? <Rows items={items} checkable={checkable} renderLabel={renderLabel} />}
    </UiTree>
  );
}
