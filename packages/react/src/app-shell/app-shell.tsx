"use client";

import { appShellMessages } from "@culmen/core";
import { createContext, use } from "react";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import type { AppShellHeaderProps, AppShellMainProps, AppShellRootProps } from "./types.ts";

const MainId = createContext("main");

export function Root({
  mainId = "main",
  skipLabel,
  className,
  children,
  ...rest
}: AppShellRootProps) {
  const { t } = useMessages(appShellMessages);
  return (
    <MainId value={mainId}>
      <div {...rest} className={classes("culmen-app-shell", className)}>
        <a
          className="culmen-app-shell__skip"
          href={`#${mainId}`}
          onClick={(event) => {
            const main = document.getElementById(mainId);
            if (main === null) return;
            event.preventDefault();
            main.focus();
          }}
        >
          {skipLabel ?? t("appShell.skip")}
        </a>
        {children}
      </div>
    </MainId>
  );
}

export function Header({ className, ...rest }: AppShellHeaderProps) {
  return <header {...rest} className={classes("culmen-app-shell__header", className)} />;
}

export function Main({ className, ...rest }: AppShellMainProps) {
  const id = use(MainId);
  return (
    <main
      id={id}
      tabIndex={-1}
      {...rest}
      className={classes("culmen-app-shell__main", className)}
    />
  );
}
