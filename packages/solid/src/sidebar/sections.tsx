import { createMemo, createSignal, For, omit, onCleanup, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import { attributeChange, sidebarMessages, type ChangeDetails } from "@culmen/core";
import { reorderPrimitive } from "@culmen/core/engines/reorder-primitive";
import { dragHandleIcon } from "@culmen/icons";
import { usePrimitive } from "@ui-sdk/solid/primitive";
import { useMessages } from "../locale/locale.tsx";
import { ActionMenu } from "../menu/action-menu.tsx";
import { SectionHandleContext } from "./section-handle.ts";

export interface SidebarSection {
  id: string;
  label: string;
}

export interface SidebarSectionsProps<Section extends SidebarSection> extends Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "children"
> {
  sections: readonly Section[];
  onOrderChange: (order: string[], details: ChangeDetails) => void;
  children: (section: () => Section) => JSX.Element;
}

export function SidebarSections<Section extends SidebarSection>(
  props: SidebarSectionsProps<Section>,
) {
  const { t } = useMessages(sidebarMessages);
  const rest = omit(props, "sections", "onOrderChange", "children", "class");
  const byId = createMemo(() => new Map(props.sections.map((section) => [section.id, section])));
  const primitive = usePrimitive(reorderPrimitive, () => ({
    order: props.sections.map((section) => section.id),
    onOrderChange: (order, details) => props.onOrderChange(order, attributeChange(details)),
    itemLabel: (id) => byId().get(id)?.label,
    message: ({ type, label, position, total }) =>
      t(`sidebar.${type}`, { section: label, position, total }),
  }));
  const { slot: useSlot } = primitive;
  const [state, setState] = createSignal(untrack(() => primitive.instance.get()));
  onCleanup(primitive.instance.subscribe(() => setState(() => primitive.instance.get())));
  const shown = createMemo(() =>
    primitive.api.reorder.order(state()).flatMap((id) => byId().get(id) ?? []),
  );
  const step = (id: string, by: -1 | 1, event: Event, handle: HTMLElement) => {
    handle.focus();
    primitive.api.step(id, by, { reason: "item-press", event });
  };
  const handleOf = (section: () => Section) => () => {
    const part = useSlot("handle", () => ({ value: section().id }));
    const at = () => shown().findIndex(({ id }) => id === section().id);
    return (
      <ActionMenu
        {...part}
        class="culmen-sidebar__handle"
        icon={dragHandleIcon}
        aria-label={t("sidebar.moveSection", { section: section().label })}
        items={[
          {
            id: "up",
            label: t("sidebar.moveUp"),
            disabled: at() === 0,
            onSelect: (event, handle) => step(section().id, -1, event, handle),
          },
          {
            id: "down",
            label: t("sidebar.moveDown"),
            disabled: at() === shown().length - 1,
            onSelect: (event, handle) => step(section().id, 1, event, handle),
          },
        ]}
      />
    );
  };
  return (
    <div {...rest} class={["culmen-sidebar__sections", props.class]}>
      <For each={shown()} keyed={(section) => section.id}>
        {(section) => {
          const part = useSlot("item", () => ({ value: section().id }), {
            class: "culmen-sidebar__section",
          });
          return (
            <div {...part}>
              <SectionHandleContext value={handleOf(section)}>
                {props.children(section)}
              </SectionHandleContext>
            </div>
          );
        }}
      </For>
    </div>
  );
}
