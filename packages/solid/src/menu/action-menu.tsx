import { omit, Show } from "solid-js";
import { moreHorizontalIcon, type IconSource } from "@culmen/icons";
import { callHandler } from "../change.ts";
import { IconButton, type IconButtonProps } from "../icon-button/icon-button.tsx";
import { createLazyMenu } from "../lazy-menu.ts";
import type { MenuAlign } from "./menu.tsx";

export interface MenuAction {
  id: string;
  label: string;
  icon?: IconSource | undefined;
  disabled?: boolean | undefined;
  keys?: string | undefined;
  onSelect: (event: Event, button: HTMLButtonElement) => void;
}

export type ActionMenuProps = Omit<IconButtonProps, "icon" | "onClick"> & {
  "aria-label": string;
  icon?: IconSource;
  align?: MenuAlign;
  items: readonly MenuAction[];
};

export function ActionMenu(props: ActionMenuProps) {
  const rest = omit(props, "items", "icon", "align");
  const menu = createLazyMenu(() => import("./action-list.tsx"));
  let button!: HTMLButtonElement;
  return (
    <>
      <IconButton
        size="sm"
        tooltip={false}
        {...rest}
        {...menu.trigger}
        onPointerEnter={(event) => {
          callHandler(props.onPointerEnter, event);
          menu.trigger.onPointerEnter();
        }}
        onFocusIn={(event) => {
          callHandler(props.onFocusIn, event);
          menu.trigger.onFocusIn();
        }}
        onFocusOut={(event) => {
          callHandler(props.onFocusOut, event);
          menu.trigger.onFocusOut();
        }}
        onKeyDown={(event) => {
          callHandler(props.onKeyDown, event);
          menu.trigger.onKeyDown(event);
        }}
        ref={(element: HTMLButtonElement) => {
          button = element;
        }}
        icon={props.icon ?? moreHorizontalIcon}
      />
      <Show when={menu.loaded()} keyed>
        {({ ActionList }) => (
          <ActionList
            anchor={button}
            label={props["aria-label"]}
            items={props.items}
            align={props.align ?? "end"}
            open={menu.open()}
            onClose={menu.close}
          />
        )}
      </Show>
    </>
  );
}
