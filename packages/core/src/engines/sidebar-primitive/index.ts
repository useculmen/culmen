import {
  createChange,
  createReorder,
  definePrimitive,
  type ChangeDetails,
  type ReorderDraft,
  type ReorderMessage,
} from "@ui-sdk/core";

export interface SidebarSectionsOptions {
  order: string[];
  onOrderChange?: (order: string[], details: ChangeDetails) => void;
  sectionLabel: (id: string) => string | undefined;
  message: (announcement: ReorderMessage) => string;
}

export interface SidebarSectionsState {
  order: string[];
  moving: ReorderDraft | null;
}

interface Keyed {
  value: string;
}

const keyed = { value: "string" } as const;

export const sidebarSectionsPrimitive = definePrimitive({
  name: "sidebar-sections",
  options: {
    order: "value",
    onOrderChange: "callback",
    sectionLabel: "value",
    message: "value",
  },
  controlled: ["order"],
  state: (options: SidebarSectionsOptions): SidebarSectionsState => ({
    order: options.order,
    moving: null,
  }),
  sync: (options) => ({ order: options.order }),
  api: (context) => {
    const change = createChange(context);
    let press: Event | undefined;
    const reorder = createReorder<SidebarSectionsState>(context, {
      slot: "section",
      key: "order",
      draft: "moving",
      set: (order, details) =>
        change("order", order, {
          ...details,
          ...(press && { reason: "item-press", event: press }),
        }),
      label: (id) => context.options().sectionLabel(id),
      message: (message) => context.options().message(message),
    });
    return {
      reorder,
      step: (id: string, by: -1 | 1, event: Event) => {
        press = event;
        try {
          return reorder.move(id, context.store.get().order.indexOf(id) + by);
        } finally {
          press = undefined;
        }
      },
    };
  },
  slots: (slot) => ({
    section: slot<Keyed>({
      props: keyed,
      attrs: (state, { api, key }) => ({
        "data-dragging": api.reorder.dragging(state, key) ? "" : undefined,
      }),
      bind: (el, part) => part.api.reorder.bind(el, part),
    }),
    handle: slot<Keyed>({
      props: keyed,
      on: {
        pointerdown: (event, { api, key }) => api.reorder.pointerdown(event, key),
      },
    }),
  }),
});
