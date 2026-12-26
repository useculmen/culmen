import { holdTreeKeys } from "@culmen/core";
import type { TreeChangeDetails, TreeMove } from "@culmen/core/engines/tree-move";
import {
  createEffect,
  createSignal,
  For,
  omit,
  Show,
  untrack,
  type Component,
  type ComponentProps,
} from "solid-js";
import { Dynamic, type JSX } from "@solidjs/web";
import {
  createTreeController,
  Tree as UiTree,
  TreeGroup as UiTreeGroup,
  TreeItem as UiTreeItem,
  TreeItemCheckbox as UiTreeItemCheckbox,
  TreeItemIndicator as UiTreeItemIndicator,
  TreeItemLabel as UiTreeItemLabel,
  type TreeItemData,
} from "@ui-sdk/solid/tree";
import { attributeChanges } from "../change.ts";
import type { TreeMovesProps } from "./tree-moves.tsx";

type Classed<P> = Omit<P, "class"> & { class?: string };

export type TreeMode = "single" | "multiple" | "none";
export type TreeRootProps<Mode extends TreeMode = "single"> = Classed<
  ComponentProps<typeof UiTree<Mode>>
> & {
  defaultItems?: TreeItemData[];
  onItemsChange?: (items: TreeItemData[], details: TreeChangeDetails) => void;
  accepts?: (item: TreeItemData, parent: TreeItemData | null) => boolean;
  renderLabel?: (item: TreeItemData) => JSX.Element;
};
export type TreeItemProps = Classed<ComponentProps<typeof UiTreeItem>>;
export type TreeLabelProps = Classed<ComponentProps<typeof UiTreeItemLabel>>;
export type TreeIndicatorProps = Classed<ComponentProps<typeof UiTreeItemIndicator>>;
export type TreeCheckboxProps = Classed<ComponentProps<typeof UiTreeItemCheckbox>>;
export type TreeGroupProps = Classed<ComponentProps<typeof UiTreeGroup>>;
export type { TreeChangeDetails, TreeItemData, TreeMove };

function Item(props: TreeItemProps) {
  const rest = omit(props, "class");
  return <UiTreeItem {...rest} class={["culmen-tree__item", props.class]} />;
}

function Label(props: TreeLabelProps) {
  const rest = omit(props, "class");
  return <UiTreeItemLabel {...rest} class={["culmen-tree__label", props.class]} />;
}

function Indicator(props: TreeIndicatorProps) {
  const rest = omit(props, "class");
  return <UiTreeItemIndicator {...rest} class={["culmen-tree__indicator", props.class]} />;
}

function Checkbox(props: TreeCheckboxProps) {
  const rest = omit(props, "class");
  return <UiTreeItemCheckbox {...rest} class={["culmen-tree__checkbox", props.class]} />;
}

function Group(props: TreeGroupProps) {
  const rest = omit(props, "class");
  return <UiTreeGroup {...rest} class={["culmen-tree__group", props.class]} />;
}

function Rows(props: {
  items: readonly TreeItemData[];
  movable: boolean;
  checkable: boolean;
  renderLabel: ((item: TreeItemData) => JSX.Element) | undefined;
}) {
  return (
    <For each={props.items} keyed={({ value }) => value}>
      {(item) => (
        <Item
          value={item().value}
          branch={item().children !== undefined}
          disabled={item().disabled ?? false}
          data-item={props.movable ? item().value : undefined}
        >
          <Label>
            <Show when={item().children}>
              <Indicator />
            </Show>
            <Show when={props.checkable}>
              <Checkbox />
            </Show>
            <span class="culmen-tree__text">{props.renderLabel?.(item()) ?? item().label}</span>
          </Label>
          <Show when={item().children}>
            {(children) => (
              <Group>
                <Rows
                  items={children()}
                  movable={props.movable}
                  checkable={props.checkable}
                  renderLabel={props.renderLabel}
                />
              </Group>
            )}
          </Show>
        </Item>
      )}
    </For>
  );
}

function Moves(props: Omit<TreeMovesProps, "heldKeys">) {
  const [loaded, setLoaded] = createSignal<{
    Moves: Component<TreeMovesProps>;
    heldKeys: () => Event[];
  }>();
  createEffect(
    () => props.root,
    (root) => {
      const heldKeys = holdTreeKeys(root);
      let isLive = true;
      import("./tree-moves.tsx").then(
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
    },
  );
  return (
    <Show when={loaded()}>
      {(part) => <Dynamic component={part().Moves} {...props} heldKeys={part().heldKeys} />}
    </Show>
  );
}

function Root<Mode extends TreeMode = "single">(props: TreeRootProps<Mode>) {
  const rest = omit(
    attributeChanges(props, "onValueChange", "onCheckedChange", "onExpandedChange"),
    "class",
    "children",
    "renderLabel",
    "items",
    "defaultItems",
    "onItemsChange",
    "accepts",
    "controller",
    "ref",
  );
  const [own, setOwn] = createSignal(untrack(() => props.defaultItems));
  const [root, setRoot] = createSignal<HTMLElement>();
  const items = () => props.items ?? own();
  const isMovable = () => props.onItemsChange !== undefined && items() !== undefined;
  const ownBranches = createTreeController();
  const branches = () => props.controller ?? (isMovable() ? ownBranches : undefined);
  return (
    <>
      <UiTree
        {...(rest as ComponentProps<typeof UiTree<Mode>>)}
        items={items()!}
        controller={branches()!}
        ref={[props.ref, setRoot]}
        class={["culmen-tree", props.class]}
      >
        {props.children ?? (
          <Rows
            items={items() ?? []}
            movable={isMovable()}
            checkable={props.checkable ?? false}
            renderLabel={props.renderLabel}
          />
        )}
      </UiTree>
      <Show when={isMovable() && root()}>
        {(element) => (
          <Moves
            root={element()}
            branches={branches()!}
            items={items()!}
            loads={props.loadChildren !== undefined}
            accepts={props.accepts}
            onItemsChange={(next, details) => {
              props.onItemsChange!(next, details);
              if (!details.canceled) setOwn(next);
            }}
          />
        )}
      </Show>
    </>
  );
}

export const Tree = { Root, Item, Label, Indicator, Checkbox, Group };
