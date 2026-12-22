import { For, omit, Show, type ComponentProps } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  Tree as UiTree,
  TreeGroup as UiTreeGroup,
  TreeItem as UiTreeItem,
  TreeItemCheckbox as UiTreeItemCheckbox,
  TreeItemIndicator as UiTreeItemIndicator,
  TreeItemLabel as UiTreeItemLabel,
  type TreeItemData,
} from "@ui-sdk/solid/tree";
import { attributeChanges } from "../change.ts";

type Classed<P> = Omit<P, "class"> & { class?: string };

export type TreeMode = "single" | "multiple" | "none";
export type TreeRootProps<Mode extends TreeMode = "single"> = Classed<
  ComponentProps<typeof UiTree<Mode>>
> & { renderLabel?: (item: TreeItemData) => JSX.Element };
export type TreeItemProps = Classed<ComponentProps<typeof UiTreeItem>>;
export type TreeLabelProps = Classed<ComponentProps<typeof UiTreeItemLabel>>;
export type TreeIndicatorProps = Classed<ComponentProps<typeof UiTreeItemIndicator>>;
export type TreeCheckboxProps = Classed<ComponentProps<typeof UiTreeItemCheckbox>>;
export type TreeGroupProps = Classed<ComponentProps<typeof UiTreeGroup>>;
export type { TreeItemData };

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

function Root<Mode extends TreeMode = "single">(props: TreeRootProps<Mode>) {
  const rest = omit(
    attributeChanges(props, "onValueChange", "onCheckedChange", "onExpandedChange"),
    "class",
    "children",
    "renderLabel",
  );
  return (
    <UiTree {...(rest as ComponentProps<typeof UiTree<Mode>>)} class={["culmen-tree", props.class]}>
      {props.children ?? (
        <Rows
          items={props.items ?? []}
          checkable={props.checkable ?? false}
          renderLabel={props.renderLabel}
        />
      )}
    </UiTree>
  );
}

export const Tree = { Root, Item, Label, Indicator, Checkbox, Group };
