import { ActionMenu } from "../menu/action-menu.tsx";
import { MenuButton, MenuLink } from "./entry.tsx";
import { Select, Selection } from "./selection.tsx";
import {
  Content,
  Footer,
  Group,
  Header,
  Inset,
  ItemActions,
  Menu,
  MenuItem,
  Provider,
  Rail,
  Root,
  SubMenu,
  Trigger,
} from "./sidebar.tsx";

export const Sidebar = {
  Provider,
  Root,
  Trigger,
  Rail,
  Header,
  Content,
  Footer,
  Group,
  Menu,
  MenuItem,
  MenuLink,
  MenuButton,
  SubMenu,
  ItemActions,
  ItemMenu: ActionMenu,
  Selection,
  Select,
  Inset,
};
export { SidebarSections } from "./sections.tsx";
export { useSidebar } from "./sidebar-state.ts";
export type * from "./types.ts";
