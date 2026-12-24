import { createMenuController } from "@ui-sdk/solid/menu";
import { createEffect, omit } from "solid-js";
import { ignoreHeldEnter } from "../held-enter.ts";
import type { MenuFocus } from "../lazy-menu.ts";
import { Menu, type MenuContentProps, type MenuRootProps } from "./menu.tsx";

export interface AnchoredMenuProps extends Omit<
  MenuContentProps,
  "anchor" | "finalFocus" | "onKeyDown"
> {
  anchor: HTMLElement;
  open: MenuFocus | null;
  onClose: () => void;
  finalFocus?: () => HTMLElement | null | undefined;
  onCheckedChange?: NonNullable<MenuRootProps["onCheckedChange"]>;
}

export function AnchoredMenu(props: AnchoredMenuProps) {
  const rest = omit(props, "open", "onClose", "onCheckedChange", "finalFocus");
  const controller = createMenuController();
  createEffect(
    () => props.open,
    (focus) => {
      if (focus) void controller.open({ focus });
      else controller.close();
    },
  );
  return (
    <Menu.Root
      controller={controller}
      onOpenChange={(open) => !open && props.onClose()}
      onCheckedChange={(checked, details) => props.onCheckedChange?.(checked, details)}
    >
      <Menu.Content
        {...rest}
        onKeyDown={ignoreHeldEnter}
        finalFocus={() => props.finalFocus?.() ?? props.anchor}
      />
    </Menu.Root>
  );
}
