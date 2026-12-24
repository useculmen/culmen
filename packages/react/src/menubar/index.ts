import { Menu } from "../menu/index.ts";
import { Root, Trigger } from "./menubar.tsx";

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
export type * from "./types.ts";
