import type { MenuTrigger } from "@ui-sdk/react/menu";
import type { Menubar } from "@ui-sdk/react/menubar";
import type { ComponentProps } from "react";
import type { Classed } from "../classes.ts";

export type MenubarRootProps = Classed<ComponentProps<typeof Menubar>>;
export type MenubarTriggerProps = Classed<ComponentProps<typeof MenuTrigger>>;
