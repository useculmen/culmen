import { omit, type ComponentProps } from "solid-js";
import { Menubar as UiMenubar } from "@ui-sdk/solid/menubar";
import { MenuTrigger as UiMenuTrigger } from "@ui-sdk/solid/menu";
import { Menu } from "../menu/menu.tsx";

type Classed<P> = Omit<P, "class" | "render"> & { class?: string };

export type MenubarRootProps = Classed<ComponentProps<typeof UiMenubar>>;
export type MenubarTriggerProps = Classed<ComponentProps<typeof UiMenuTrigger>>;

function Root(props: MenubarRootProps) {
  const rest = omit(props, "class");
  return <UiMenubar {...rest} class={["culmen-menubar", props.class]} />;
}

function Trigger(props: MenubarTriggerProps) {
  const rest = omit(props, "class");
  return <UiMenuTrigger {...rest} class={["culmen-menubar__trigger", props.class]} />;
}

export const Menubar = {
  Root,
  Menu: Menu.Root,
  Trigger,
  Content: Menu.Content,
  Item: Menu.Item,
  CheckboxItem: Menu.CheckboxItem,
  RadioGroup: Menu.RadioGroup,
  RadioItem: Menu.RadioItem,
  Sub: Menu.Sub,
  SubTrigger: Menu.SubTrigger,
  SubContent: Menu.SubContent,
  Group: Menu.Group,
  GroupLabel: Menu.GroupLabel,
  Separator: Menu.Separator,
};
