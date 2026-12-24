"use client";

import { MenuTrigger } from "@ui-sdk/react/menu";
import { Menubar } from "@ui-sdk/react/menubar";
import { classes } from "../classes.ts";
import type { MenubarRootProps, MenubarTriggerProps } from "./types.ts";

export function Root({ className, ...rest }: MenubarRootProps) {
  return <Menubar {...rest} className={classes("culmen-menubar", className)} />;
}

export function Trigger({ className, ...rest }: MenubarTriggerProps) {
  return <MenuTrigger {...rest} className={classes("culmen-menubar__trigger", className)} />;
}
