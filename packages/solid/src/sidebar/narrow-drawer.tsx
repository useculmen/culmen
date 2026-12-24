import type { JSX } from "@solidjs/web";
import { Drawer } from "../drawer/drawer.tsx";

export interface NarrowDrawerProps {
  side: "left" | "right";
  open: boolean;
  onOpenChange: (open: boolean) => void;
  label: string | false;
  finalFocus: () => HTMLElement | null;
  children: JSX.Element;
}

export function NarrowDrawer(props: NarrowDrawerProps) {
  return (
    <Drawer.Root
      side={props.side}
      open={props.open}
      onOpenChange={(open) => props.onOpenChange(open)}
    >
      <Drawer.Content
        class="culmen-sidebar__drawer"
        aria-label={props.label}
        finalFocus={() => props.finalFocus()}
      >
        {props.children}
      </Drawer.Content>
    </Drawer.Root>
  );
}
