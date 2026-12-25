import {
  createMemo,
  createSignal,
  createUniqueId,
  For,
  merge,
  omit,
  onCleanup,
  Show,
  untrack,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import { attributeChange, reorderListMessages, type SpecProps } from "@culmen/core";
import {
  sameValue,
  type ListChangeDetails,
  type ListMove,
  type MoveOrigin,
} from "@culmen/core/engines/reorder";
import { reorderPrimitive } from "@culmen/core/engines/reorder-primitive";
import type spec from "@culmen/core/specs/reorder-list";
import { dragHandleIcon } from "@culmen/icons";
import { usePrimitive } from "@ui-sdk/solid/primitive";
import { useMessages } from "../locale/locale.tsx";
import { ActionMenu, type MenuAction } from "../menu/action-menu.tsx";
import { createMovedFocus } from "../moved-focus.ts";

export type { ListChangeDetails, ListMove };

type ReorderListSpecProps = SpecProps<typeof spec>;

export interface ReorderListItem {
  id: string;
  label: string;
}

export interface ReorderListProps<T extends ReorderListItem>
  extends
    ReorderListSpecProps,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, "children" | keyof ReorderListSpecProps> {
  items?: readonly T[];
  defaultItems?: readonly T[];
  onItemsChange?: (items: T[], details: ListChangeDetails) => void;
  children?: (item: T) => JSX.Element;
}

export function ReorderList<T extends ReorderListItem>(props: ReorderListProps<T>) {
  const { t } = useMessages(reorderListMessages);
  const rest = omit(
    props,
    "readOnly",
    "items",
    "defaultItems",
    "onItemsChange",
    "children",
    "class",
  );
  const hintId = createUniqueId();
  const [own, setOwn] = createSignal<readonly T[]>(untrack(() => props.defaultItems ?? []));
  const items = () => props.items ?? own();
  const byId = createMemo(() => new Map(items().map((item) => [item.id, item])));
  const inOrder = (order: readonly string[]) => order.flatMap((id) => byId().get(id) ?? []);

  const {
    api,
    instance,
    slot: useSlot,
  } = usePrimitive(reorderPrimitive, () => ({
    order: items().map(({ id }) => id),
    readOnly: props.readOnly,
    preview: true,
    onOrderChange: (order, details) => {
      const next = inOrder(order);
      props.onItemsChange?.(next, attributeChange(details) as ListChangeDetails);
      if (!details.canceled) setOwn(next);
    },
    itemLabel: (id) => byId().get(id)?.label,
    message: ({ type, label, position, total }) =>
      t(`reorderList.${type}`, { item: label, position, total }),
  }));
  const [state, setState] = createSignal(untrack(() => instance.get()));
  onCleanup(instance.subscribe(() => setState(() => instance.get())));
  const order = createMemo(() => inOrder(api.reorder.order(state())).map(({ id }) => id), {
    equals: sameValue,
  });
  createMovedFocus(order);

  const Row = (row: { id: string }) => {
    const item = createMemo(() => byId().get(row.id), { equals: sameValue });
    const view = merge(() => item() ?? {}) as T;
    const part = useSlot("item", () => ({ value: row.id }), {
      class: "culmen-reorder-list__item",
    });
    const handle = useSlot("handle", () => ({ value: row.id }));
    const action = (
      id: "moveUp" | "moveDown" | "moveToTop" | "moveToBottom",
      disabled: boolean,
      move: (origin: MoveOrigin) => void,
    ): MenuAction => ({
      id,
      label: t(`reorderList.${id}`),
      disabled,
      onSelect: (event, button) => {
        button.focus();
        move({ reason: "item-press", event });
      },
    });
    const actions = () => {
      const { id } = row;
      const isFirst = order()[0] === id;
      const isLast = order().at(-1) === id;
      return [
        action("moveUp", isFirst, (origin) => api.step(id, -1, origin)),
        action("moveDown", isLast, (origin) => api.step(id, 1, origin)),
        action("moveToTop", isFirst, (origin) => api.move({ item: id, index: 0 }, origin)),
        action("moveToBottom", isLast, (origin) => api.move({ item: id }, origin)),
      ];
    };
    return (
      <li {...part} data-item={row.id}>
        <Show when={!props.readOnly}>
          <ActionMenu
            {...handle}
            class="culmen-reorder-list__handle"
            icon={dragHandleIcon}
            align="start"
            aria-label={t("reorderList.handle", { item: view.label })}
            aria-describedby={hintId}
            items={actions()}
          />
        </Show>
        <div class="culmen-reorder-list__content">
          <Show when={props.children} fallback={view.label}>
            {(content) => <>{content()(view)}</>}
          </Show>
        </div>
      </li>
    );
  };

  return (
    <div
      role="group"
      {...rest}
      class={["culmen-reorder-list", props.class]}
      data-read-only={props.readOnly ? "" : undefined}
    >
      <Show when={!props.readOnly}>
        <span class="culmen-reorder-list__hint" id={hintId}>
          {t("reorderList.hint")}
        </span>
      </Show>
      <ul class="culmen-reorder-list__items" role="list">
        <For each={order()}>{(id) => <Row id={id} />}</For>
      </ul>
    </div>
  );
}
