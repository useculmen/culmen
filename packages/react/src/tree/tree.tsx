"use client";

import { attributeChange, holdTreeKeys } from "@culmen/core";
import {
  createTreeController,
  Tree as UiTree,
  TreeGroup as UiTreeGroup,
  TreeItem as UiTreeItem,
  TreeItemCheckbox as UiTreeItemCheckbox,
  TreeItemIndicator as UiTreeItemIndicator,
  TreeItemLabel as UiTreeItemLabel,
} from "@ui-sdk/react/tree";
import {
  createContext,
  memo,
  use,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import { classes } from "../classes.ts";
import { mergeRefs } from "../refs.ts";
import { sameProps, useKeptCallback } from "../use-kept.ts";
import type { TreeMovesProps } from "./tree-moves.tsx";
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
  isMovable: boolean;
  checkable: boolean;
  renderLabel: ((item: TreeItemData) => ReactNode) | undefined;
}

function RowView({ item, isMovable, checkable, renderLabel }: RowProps) {
  return (
    <Item
      value={item.value}
      branch={item.children !== undefined}
      disabled={item.disabled ?? false}
      data-item={isMovable ? item.value : undefined}
    >
      <Label>
        {item.children && <Indicator />}
        {checkable && <Checkbox />}
        <span className="culmen-tree__text">{renderLabel?.(item) ?? item.label}</span>
      </Label>
      {item.children && (
        <Group>
          <Rows
            items={item.children}
            isMovable={isMovable}
            checkable={checkable}
            renderLabel={renderLabel}
          />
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

const Given = createContext<Shown>({
  items: [],
  isMovable: false,
  checkable: false,
  renderLabel: undefined,
});

const GivenRows = () => <Rows {...use(Given)} />;

type Change<Mode extends TreeMode, Name extends keyof TreeRootProps<Mode>> = NonNullable<
  TreeRootProps<Mode>[Name]
>;

const loadMoves = () => import("./tree-moves.tsx");

function Moves(props: Omit<TreeMovesProps, "heldKeys">) {
  const { root } = props;
  const [loaded, setLoaded] = useState<{
    Moves: ComponentType<TreeMovesProps>;
    heldKeys: () => Event[];
  }>();
  useEffect(() => {
    const heldKeys = holdTreeKeys(root.current!);
    let isLive = true;
    loadMoves().then(
      ({ TreeMoves }) => {
        if (isLive) setLoaded({ Moves: TreeMoves, heldKeys });
      },
      (error: unknown) => {
        heldKeys();
        throw error;
      },
    );
    return () => {
      isLive = false;
      heldKeys();
    };
  }, [root]);
  return loaded && <loaded.Moves {...props} heldKeys={loaded.heldKeys} />;
}

const KeptTree = memo(UiTree, sameProps) as typeof UiTree;

export function Root<Mode extends TreeMode = "single">({
  className,
  children,
  items: given,
  defaultItems,
  onItemsChange,
  accepts,
  renderLabel,
  controller,
  ref,
  onValueChange,
  onCheckedChange,
  onExpandedChange,
  ...rest
}: TreeRootProps<Mode>) {
  const { checkable = false } = rest;
  const [own, setOwn] = useState(defaultItems);
  const root = useRef<HTMLDivElement>(null);
  const [ownBranches] = useState(() => createTreeController());
  const known = given ?? own;
  const items = known ?? [];
  const isMovable = onItemsChange !== undefined && known !== undefined && children == null;
  const branches = controller ?? ownBranches;
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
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
    <Given value={{ items, isMovable, checkable, renderLabel }}>
      <KeptTree<Mode>
        {...(rest as TreeRootProps<Mode>)}
        items={items}
        {...((isMovable || controller) && { controller: branches })}
        ref={attach}
        className={classes("culmen-tree", className)}
        onValueChange={changeValue}
        onCheckedChange={changeChecked}
        onExpandedChange={changeExpanded}
      >
        {children ?? <GivenRows />}
      </KeptTree>
      {isMovable && (
        <Moves
          root={root}
          branches={branches}
          items={items}
          loads={rest.loadChildren !== undefined}
          accepts={accepts}
          onItemsChange={(next, details) => {
            onItemsChange(next, details);
            if (!details.canceled) setOwn(next);
          }}
        />
      )}
    </Given>
  );
}
