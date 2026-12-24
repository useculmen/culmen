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
import { createContext, memo, use, type ReactNode } from "react";
import { classes } from "../classes.ts";
import { sameProps, useKeptCallback } from "../use-kept.ts";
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

interface RowProps {
  item: TreeItemData;
  checkable: boolean;
  renderLabel: ((item: TreeItemData) => ReactNode) | undefined;
}

function RowView({ item, checkable, renderLabel }: RowProps) {
  return (
    <Item value={item.value} branch={item.children !== undefined} disabled={item.disabled ?? false}>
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
  );
}

const Row = memo(RowView, sameProps);

function Rows({ items, ...rest }: Shown) {
  return (
    <>
      {items.map((item) => (
        <Row key={item.value} item={item} {...rest} />
      ))}
    </>
  );
}

type Shown = Omit<RowProps, "item"> & { items: readonly TreeItemData[] };

const Given = createContext<Shown>({ items: [], checkable: false, renderLabel: undefined });

const GivenRows = () => <Rows {...use(Given)} />;

type Change<Mode extends TreeMode, Name extends keyof TreeRootProps<Mode>> = NonNullable<
  TreeRootProps<Mode>[Name]
>;

const KeptTree = memo(UiTree, sameProps) as typeof UiTree;

export function Root<Mode extends TreeMode = "single">({
  className,
  children,
  items = [],
  renderLabel,
  onValueChange,
  onCheckedChange,
  onExpandedChange,
  ...rest
}: TreeRootProps<Mode>) {
  const { checkable = false } = rest;
  const changeValue = useKeptCallback<Change<Mode, "onValueChange">>((value, details) =>
    onValueChange?.(value, attributeChange(details)),
  );
  const changeChecked = useKeptCallback<Change<Mode, "onCheckedChange">>((checked, details) =>
    onCheckedChange?.(checked, attributeChange(details)),
  );
  const changeExpanded = useKeptCallback<Change<Mode, "onExpandedChange">>((expanded, details) =>
    onExpandedChange?.(expanded, attributeChange(details)),
  );
  return (
    <Given value={{ items, checkable, renderLabel }}>
      <KeptTree<Mode>
        {...(rest as TreeRootProps<Mode>)}
        items={items}
        className={classes("culmen-tree", className)}
        onValueChange={changeValue}
        onCheckedChange={changeChecked}
        onExpandedChange={changeExpanded}
      >
        {children ?? <GivenRows />}
      </KeptTree>
    </Given>
  );
}
