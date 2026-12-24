import type { ComponentPropsWithRef } from "react";

export interface AppShellRootProps extends ComponentPropsWithRef<"div"> {
  mainId?: string | undefined;
  skipLabel?: string | undefined;
}

export type AppShellHeaderProps = ComponentPropsWithRef<"header">;

export type AppShellMainProps = ComponentPropsWithRef<"main">;
